# T03 — Network layer in packages/core

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T01 + owner gate
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-network, branch feat/rabdi-network (created at release; never push)
- **Port:** 3122

## Inputs
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- T01 recommended SDK strategy and RPC matrix; `packages/core/src/client.ts`; `.env.example`

## Milestones
- [x] Network registry: tiramisu and rabdi (id, chain, RPC/WS, explorer, data explorer, block time, page size, key style: header for Tiramisu, URL path for Rabdi); `ARKIV_NETWORK` default rabdi; per-network RPC/key env overrides. Rabdi key: `ARKIV_RABDI_ACCESS_KEY` (owner has one, in the repo-root `.env`; never print it); Tiramisu keeps `ARKIV_API_KEY`. In a worktree, symlink the main checkout's `.env` rather than copying it
- [x] SDK per T01; `createArkivClient(network, …)`; query helpers that hide paging differences (cursor vs offset, 200 vs 100)
- [x] Tests: registry, client per network, Tiramisu behaviour identical to main

## Acceptance criteria
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07, added after claim; Orchestrator added F07 from this handoff at merge)
- [x] pnpm test, typecheck, build green; no Tiramisu behaviour change
- [x] Access key never logged or returned in errors
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:09:24Z 3/3 done. Registry + per-network client + query helpers; 678/678 tests (base 654), typecheck, build green; live smoke on both public nodes and keyed Rabdi. Candidate 08843cb.
- 2026-12-04T17:09:30Z notify intent: key 2026-12-04-rabdi-support:T03@08843cb0afd6c92706c1fc0dd9f97b02480a9513:review; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (ak-orch.sh get arkiv-agent); route ak-nudge.sh send kind=review board=04cffa8; attempt 1.
- 2026-12-04T17:09:30Z notify result: queued (watcher live), message C43E847C-AD41-40EF-B116-57E8969F3E5E; delivery and acknowledgement unverified.

## Handoff
- **Candidate:** `08843cb` on `feat/rabdi-network` (local worktree, not pushed: task says never push). Code only in `packages/core` plus one-line caller updates and `.env.example`.
- **Registry (`network.ts`):** `NETWORKS.{rabdi,tiramisu}`: chain id, RPC/WS, explorer, data explorer (Tiramisu `data.arkiv.network`; Rabdi `null`, none found serving Rabdi), block time, page size (200/100), `paging` (cursor/offset), `keepsPastState`, `keyStyle` (header/path), env names. `ARKIV_NETWORK` allowlist via `networkFromEnv()` (default rabdi, unknown value throws) and `parseNetwork()` for untrusted input. Tiramisu keeps `ARKIV_RPC_URL`/`ARKIV_API_KEY`; Rabdi uses `ARKIV_RABDI_RPC_URL`/`ARKIV_RABDI_ACCESS_KEY`; neither reads the other's.
- **Client (`client.ts`):** `createArkivClient(network, { signal, retryCount, onResponse, env })`. Tiramisu: SDK 0.8.1, `tiramisu` chain, `X-API-KEY`; a test proves its requests are byte-identical to main's client (URL, headers, body, chain). Rabdi: SDK 1.0.1 via `@arkiv-network/sdk-v1` alias, chain from the registry; the key is appended to the URL path only inside viem's `fetchFn`, so viem's URL (and every viem error message) never holds it. `redactKeys()` also applied in `attempt()` and query errors.
- **Query helpers (`query.ts`, `rows.ts`, `page-token.ts`):** `queryPage` / `queryAll` / `getEntityRow` / `entityCount` on either network, raw `arkiv_query` with zod-checked rows decoded by declared type. New finding while building: Rabdi keeps **no** past state (`atBlock` even 1 block back fails, -32006) and its cursor breaks when the head moves (~2 s, -32005), so Rabdi pages by offset over `ORDER BY $key ASC` at the head (as SDK 1.0 does); Tiramisu keeps cursor + pinned block. Tokens are opaque and fingerprinted (query, fields, limit, network): a mismatched token is refused locally. Payload/contentType are dropped from Rabdi selects. Errors carry only the node's message, not viem's URL/body dump.
- **Callers:** indexer (cli, fees, verify, fixtures) and app `lib/ask.ts` now call `createArkivClient("tiramisu", ...)` explicitly, so nothing changes until T04/T05 wire `ARKIV_NETWORK`/the switcher. `ARKIV_NETWORK` is therefore not in `.env.example` yet (it would do nothing); T04/T05 should add it.
- **Checks:** `vitest run` 678/678 (base 654, +24 new in core); `pnpm -r typecheck` and `pnpm -r build` green. Live smoke (temporary script, deleted): Tiramisu 3 pages 600/600 unique at one block, Rabdi public and keyed 3 pages 300/300 unique, getEntity, entityCount, a bad query returns `query -32002` with the node's text; key found in no output or error. Keyed Rabdi limit is 5,000 per window (public 2,000). Prod e2e not run (no app behaviour change).
- **Notes for T04/T05/T07:** Rabdi reads are head-only: Ask's "pin the block across pages" cannot hold there (pages may differ by a few blocks; `Page.block` says which). `NOT` and non-indexed predicates on Rabdi (A06) are not handled here; that is Ask/T05. Worktree `.env` is a symlink to the main checkout's (gitignored). pnpm is not installed on this Mac; I ran it as `npx pnpm@11.1.2`.
- **Next action:** Orchestrator reviews; T04 can start from this layer.


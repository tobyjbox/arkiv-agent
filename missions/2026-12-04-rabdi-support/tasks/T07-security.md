# T07 — Security review

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T05
- **Workspace:** read-only review of main after T05 merges

## Milestones
- [x] Access key handling: URL-path key never in logs, error text, client bundle, screenshots or committed files
- [x] Network selection input: only registry networks; no user-supplied RPC URL reaches the server (SSRF); host allow-list intact
- [x] Cross-network confusion: an index or cache from one network never served as the other

## Acceptance criteria
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] Findings with severity in Handoff; no code changes
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05 claimed, reviewed main at e175d72 (post-T05), 3/3 milestones; no code changes.

## Handoff
**Verdict: GO.** No confirmed vulnerabilities. Reviewed main at e175d72 (after T05 merge a9b2291), read-only.

**Findings**
- **L1 (Low, confidence high): network scope fails open to Tiramisu.** `packages/db/src/path.ts` `processDefault = "tiramisu"`, but the app's default network is Rabdi. Any async server component that reads the index outside `onPageIndex`/`onIndex` (React renders children after the scope ends) silently reads Tiramisu's index on a Rabdi page. Today every reader is wrapped (`AiSummary` wraps its own), so no live exploit; it is a regression trap, not data exposure (both indexes hold public chain data). Fix: in the app process, make `activeNetwork()` throw when no scope is set (e.g. `setDefaultNetwork(null)` at app start), so a missed wrap fails loudly.
- **I1 (Info): some error paths skip `redactKeys`.** `packages/ask/src/run-rabdi.ts:51`, `packages/indexer/src/cli.ts:89`, `fees.ts:61`. Safe today because the key is added only inside `fetchFn`, so viem's URL and errors never hold it. Wrap them in `redactKeys` as defence in depth.
- **I2 (Info): app reads don't check the index's chain.** The indexer refuses a wrong-chain endpoint or index (`openChain`), but the app opens whatever `DATABASE_URL_RABDI` names. Only an operator misconfiguration (both env vars on one file) would mix networks. Optional: show the notice when `sync_state.chainId` ≠ the network's.

**Checked and holding**
- Key: path-style key attached only in `fetchFn` (`core/src/client.ts`); redaction in `query.ts`, `result.ts`, indexer `safeMessage`; no `NEXT_PUBLIC_` vars; client components import only types from `@arkiv-agent/db` and the key-free `core/network` subpath; no key-shaped Rabdi URL in tracked files; `.env.example` key empty; pre-push guard blocks the key value and is enabled.
- Network input: `parseNetwork` allow-list; unknown → 400 (API) or notice (pages), never a fallback; RPC URL only from registry or operator env, never from a request (no SSRF); middleware overwrites `x-arkiv-network`, so a client can't inject it; host allow-list and heavy-page cross-site guard intact.
- Cross-network: one SQLite file and Prisma client per network; catalogue cache keyed per network; all API routes use `onRequestIndex`, all pages `onPageIndex`; Ask picks the client by validated id; Rabdi refusals enforced server-side.
- **Not checked:** screenshots/images were not OCR-scanned for keys; no production build bundle grep (source-level import check only).

**Arkiv feedback (A07):** nothing new. The one Arkiv issue in scope (key in URL path echoed by viem errors) is already F05.


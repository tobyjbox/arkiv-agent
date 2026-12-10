# PLAN — 2026-12-10-sorbet-spike

## Scope
Spike only: find out what ArkivAgent needs to support the Sorbet testnet (as the third network next to Rabdi and Tiramisu), and propose the implementation tasks. No production code changes in this mission.

## Non-goals
Implementing Sorbet support (next mission, after owner approval); the Sourcify Explorer app; changing Rabdi or Tiramisu behaviour; touching the running stack.

## Orchestrator leads (unverified, 2026-12-10T17:37:56Z; T01 verifies)
Quick probes before the owner redirected the work to Coder. Treat as leads, not findings.
- Endpoints (from the Sourcify Explorer bundle): RPC https://rpc.sorbet.db-chain.testnet.arkiv.network, explorer https://sorbet.explorer.arkiv.network (HTTP 200). Chain id 0x7598bf (7706815), head ~1.88M, `reth/v2.5.0` (Tiramisu's version; Rabdi is v2.7.0). Public RateLimit header shows a very high limit; no key seen.
- `arkiv_getEntityCount` 15,712,156 (Rabdi ~152k). Sampled rows have `createdAt: 0x0` (seeded at genesis, gzip payloads, ~4.3 KB per row as JSON). Only ~60 live entities with `$createdAt > u64(0)`; post-genesis creates seem to expire in ~900 blocks.
- `eth_getLogs` on the registry (0x44…44) answered at -2k, -20k, -200k and -1M blocks (no Rabdi-style history gap). Only `EntityCreated` seen in samples, ~66 per 1,000 blocks.
- `arkiv_query`: options `atBlock, select, limit, cursor` (no `offset`), node max limit 200, `atBlock` 1000 and head-5000 both answered; select accepts `payload` and `contentType` but not `count`. Query language is Rabdi-style (`$expiresAt`, typed literals `u64()`, no `!=`).
- Code seams: `packages/core/src/network.ts` (allowlist + capability flags) plus name branches in `core/src/client.ts`, `indexer/src/setup.ts`, `abi.ts`, `attributes.ts`, `cli.ts`, `verify.ts`, `db/src/path.ts`, app `api/ask/run/route.ts`, `catalogue/[id]/page.tsx`, `financials/page.tsx`, `ask-view.tsx`, `lib/first-run.ts`.

## Tasks
- T01 (Coder, frontier): Sorbet feasibility spike → `docs/sorbet-spike.md` + a proposed task list for the implementation mission.

## Done criteria
- `docs/sorbet-spike.md` answers, with evidence: endpoints, chain id, which SDK line (0.8.1 / 1.0.1) works, query/paging/past-state capabilities, history getLogs, calldata + attribute encoding (does our `decodeOps`/`abi.ts` decode Sorbet creates correctly), rate limits/keys, and the genesis-seeded state (how to import it, size and time estimate).
- A recommended approach with options where the owner must choose (notably: genesis snapshot import or events-only), and a proposed implementation task list with dependencies.
- Every hard-coded network-name branch in the code listed with what Sorbet needs there.
- Arkiv friction logged in `arkiv/arkiv-feedback.md`; no production code changed; gate green.
- Then: orchestrator writes the implementation PLAN from the spike for owner approval.

Approval: owner in chat, 2026-12-10T17:37:56Z ("fan this out to Coder").

## Amendments

# T01 — Network layer: `sorbet` as a third network, capability flags instead of name branches

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/sorbet-network, worktree ~/dev/worktrees/arkiv-agent-sorbet-network (created by the orchestrator from main); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine.
- `docs/sorbet-spike.md` (sections "Answer", "Code map", "Proposed implementation tasks" row T01). Sorbet = Tiramisu node build: SDK 0.8.1, cursor paging, page size 200, payload fields, getLogs at any age, Tiramisu attribute format. Chain id 7706815, RPC https://rpc.sorbet.db-chain.testnet.arkiv.network, explorer https://sorbet.explorer.arkiv.network, no key seen.
- Coder is running T08 (local-size design) in parallel; it will shape the indexer/summary tasks, not this one.

## Milestones
- [x] `sorbet` in `packages/core/src/network.ts` (allowlist, env vars `ARKIV_SORBET_RPC_URL`/`ARKIV_SORBET_ACCESS_KEY`, keyStyle per spike) with capability flags (`sdk`, `history`, `attrFormat`, `genesisSeeded`) per the spike
- [x] Replace network-name branches in core/indexer/db/app with the flags (code map in the spike); Sorbet takes the Tiramisu paths; Rabdi and Tiramisu behaviour unchanged
- [x] 0.8.1 client for Sorbet, DB path (`DATABASE_URL_SORBET`, `data/arkiv-agent-sorbet.db`), `web3_clientVersion` check where the chain guard runs
- [x] Tests for the flags and Sorbet wiring; gate green (unit, typecheck, build); `.env.example` updated

## Acceptance criteria
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:01:53Z claimed (board 375d972 on feat/sorbet-network).
- 2026-12-10T18:07:09Z impl 6654c8d; gate green (vitest 96 files / 935 tests, tsc on every package, next build). Read-only live check on Sorbet: chain 7706815, genesis 0x8b2991…ddaf, `reth/v2.5.0-189c0df` (matches the probed build), 15,712,156 entities. Nothing under `data/`, no indexer, no :3101 touched.

## Handoff
**What changed** (impl 6654c8d, branch feat/sorbet-network):
- `packages/core/src/network.ts`: `Network = Capabilities & {…}` with `sdk` ("0.8" | "1.0"), `history` ("logs" | "walk"), `attrFormat` ("tiramisu" | "rabdi"), `genesisSeeded`, `probedClient`. `sorbet` entry: chain 7706815, rpc/wss `rpc.sorbet.db-chain.testnet.arkiv.network`, explorer `sorbet.explorer.arkiv.network`, no Data Explorer, page 200, cursor, payload fields, past state, header key, env `ARKIV_SORBET_RPC_URL` / `ARKIV_SORBET_ACCESS_KEY`, `nativeSymbol` "GLM". `isUnprobedClient()`.
- `packages/core/src/client.ts`: `createArkivClient` picks the SDK by `sdk`; new `createSdk08Client(id)` (throws on a 1.0 network). Tiramisu keeps the SDK's own `tiramisu` chain (the "exactly as before" test still passes); Sorbet gets a registry chain.
- Indexer: `indexerSetup` by `history` (`logs(id)` generalises the Tiramisu setup: client, key-aware default rate, `format: attrFormat`); calldata cache by `history === "walk"`; `verify --attrs` by `sdk === "0.8"` (so Sorbet is allowed); `AttrFormat` now lives in core. `openChain` warns (never refuses) when `web3_clientVersion` isn't the probed build; the reader's `identity()` returns `clientVersion`.
- DB: `DATABASE_URL_SORBET`, `data/arkiv-agent-sorbet.db`.
- App: Ask route by `sdk` and `arkiv(network)` (it was hard-wired to Tiramisu's client, so Sorbet would have read Tiramisu); Ask limits by `sdk`; catalogue snippet branch and caption by `sdk` and network name; `FIRST_RUN.sorbet` placeholder copy.
- `.env.example`: Sorbet endpoint/key and DB lines.
- Tests: flags per network and their agreement with `paging`/`hasPayloadFields`; Sorbet entry; Sorbet client (own chain, endpoint, header key, never Tiramisu's key); `createSdk08Client`; probed-build warning in `openChain`; `indexerSetup` for Sorbet and Rabdi; Sorbet DB path.

**Deviations / decisions, flagged:**
- `attrFormat` keeps the values `"tiramisu" | "rabdi"` rather than renaming them by SDK line as the spike suggested: the decoders switch on these values throughout, and a rename would churn them with no behaviour change. The doc comment says they are named by node line.
- `--network both` stays **Rabdi + Tiramisu** (`BOTH_NETWORKS`). With `NETWORK_IDS` it would have started a Sorbet indexer for anyone running `both`, the live stack included. A three-way option is T02's call.
- Name checks left on purpose: `financials/page.tsx` (Tiramisu's published lifetime finding is about Tiramisu itself; the spike's table also says "none"), e2e specs (QA, T04) apart from adding `sorbet` to one name map so typecheck passes, and `scripts/spike/*`.
- `probedClient` is a new field beyond the four flags: it's what the `web3_clientVersion` check compares against.

**For T03 (copy and surfaces, not done here):** the switcher will list Sorbet as soon as this merges (it reads `NETWORK_IDS`); the 0.8.1 catalogue snippet still imports the SDK's `tiramisu` chain, so on Sorbet it needs a `defineChain`; `FIRST_RUN.sorbet` is placeholder copy; first-run/page copy and Ask wording ("Ask on Tiramisu" in the Rabdi refusal) are untouched.
**For T02:** `indexerSetup("sorbet")` already returns the logs setup with the Sorbet client and `tiramisu` format; `ARKIV_RPS` is shared by the logs networks, with its default keyed on each network's own key.

**How to verify:** `vitest run packages/core packages/indexer/test/setup.test.ts packages/indexer/test/sync.test.ts packages/db/test/network-scope.test.ts`; `git grep -nE '(===|!==) *"(rabdi|tiramisu)"' -- '*.ts' '*.tsx' ':!*.test.ts' ':!**/e2e/**' ':!scripts/**'` leaves only the decoders' format checks, financials, and `client.ts` keeping the SDK's own chain for Tiramisu.

**Notes:** no new dependencies; no new Arkiv friction (F21 already covers no capability method and no `sorbet` chain in the SDK). pnpm isn't installed on this account, so the gate ran on the main checkout's installed packages, with this worktree's own `@arkiv-agent/*` links and a copy of the generated Prisma client (all ignored, nothing committed).

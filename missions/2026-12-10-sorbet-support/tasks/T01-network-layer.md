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
- [ ] `sorbet` in `packages/core/src/network.ts` (allowlist, env vars `ARKIV_SORBET_RPC_URL`/`ARKIV_SORBET_ACCESS_KEY`, keyStyle per spike) with capability flags (`sdk`, `history`, `attrFormat`, `genesisSeeded`) per the spike
- [ ] Replace network-name branches in core/indexer/db/app with the flags (code map in the spike); Sorbet takes the Tiramisu paths; Rabdi and Tiramisu behaviour unchanged
- [ ] 0.8.1 client for Sorbet, DB path (`DATABASE_URL_SORBET`, `data/arkiv-agent-sorbet.db`), `web3_clientVersion` check where the chain guard runs
- [ ] Tests for the flags and Sorbet wiring; gate green (unit, typecheck, build); `.env.example` updated

## Acceptance criteria
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

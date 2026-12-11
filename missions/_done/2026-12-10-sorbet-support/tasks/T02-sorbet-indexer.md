# T02 — Indexer: Sorbet events on the logs path

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch feat/sorbet-indexer, worktree ~/dev/worktrees/arkiv-agent-sorbet-indexer (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] Indexer setup for Sorbet by capability flags (Tiramisu reader, SDK 0.8.1, Tiramisu attr format), DB file, chain guard
- [x] `verify --attrs` and a recorded Sorbet fixture with tests
- [x] Events backfill of the load-generator stream on a scratch DB, timings in the handoff
- [x] `data/run/start.sh`-ready command line for a Sorbet indexer (document it; don't start it)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:16:20Z claimed (board 28261d9 on feat/sorbet-indexer, fast-forwarded to main first, so T01 and T03 are in).
- 2026-12-10T18:18:48Z impl 7b1e8bf; gate green: vitest 99 files / 948 tests, tsc (indexer, core, db), next build. Scratch backfill and verify done, numbers below. Nothing under the main checkout's `data/`, no running indexer, no :3101 touched.

## Handoff
**What changed** (impl 7b1e8bf, branch feat/sorbet-indexer):
- **Setup by flags, DB file, chain guard:** already in T01 (merged): `indexerSetup("sorbet")` is the logs setup (Tiramisu reader, SDK 0.8.1 client with Sorbet's chain, `tiramisu` attribute format, current state from `getEntity`), `DATABASE_URL_SORBET` / `data/arkiv-agent-sorbet.db`, and `openChain`'s chain-id/genesis guard plus the `web3_clientVersion` warning. Confirmed end to end by the backfill below.
- **Fixture:** `src/fixtures/record.ts` takes `--network` (any SDK 0.8 network; default tiramisu, so `fixtures:record` is unchanged) and `--blocks`. New script `fixtures:record-sorbet` (400 blocks). Recorded `test/fixtures/sorbet-window.json`: chain 7706815, blocks 1882190–1882589, 26 `EntityCreated` from the one load-generator owner (random test data, checked: no URLs, emails or paths).
- **Tests:** `test/sorbet-fixture.test.ts`: the fixture is Sorbet's chain; every create decodes; enrichment with `NETWORKS.sorbet.attrFormat` writes every create with 0 failures and no `$` system cells in attributes.
- **verify:** `--attrs` already runs on Sorbet (T01). On a `genesisSeeded` network, the live-count line now says the node's count includes seeded records an events index can't hold, instead of reporting "-15,712,096 (100%)" against an expected lag.
- **README:** the Sorbet indexer command, `--network both` = Rabdi + Tiramisu, and the measured first run.

**Scratch backfill (2026-12-10, `DATABASE_URL_SORBET` in my scratchpad, public endpoint, no key):** `tsx src/cli.ts --network sorbet`: migrations applied, then **blocks 1..1,882,612, 123,074 events in 15 s**, 17 s in all including aggregates; 60 live at the end; DB **57 MB**. `verify --attrs 3`: **3/3 match** the chain's attribute names, types and values. (Decode wrote 3 of the 60 live: the busy-owner 1-in-16 sampling applies to the load generator, as on the other networks.)

**Start command (documented, not started):** one more line for `data/run/start.sh`, beside the existing `indexer` case (which runs `--network both` = Rabdi + Tiramisu, so it won't pick up Sorbet):
```
sorbet)  nohup pnpm index --network sorbet --watch >>$R/indexer-sorbet.log 2>&1 </dev/null & echo $! > $R/indexer-sorbet.pid ;;
```
and add `indexer-sorbet` to the `stop` loop (`for p in app indexer indexer-sorbet`) and to the default case (`"$0" sorbet`). The pnpm-free form is in the README ("one process per network" section). No key or extra env vars needed; `ARKIV_RPS` (default 8 req/s) governs its decode reads.

**Deviations:** none from the spec. The first milestone's code landed in T01, as noted. No new Arkiv friction: getLogs over the whole chain was fast and clean (F21/F22/F23 already cover Sorbet's known gaps).

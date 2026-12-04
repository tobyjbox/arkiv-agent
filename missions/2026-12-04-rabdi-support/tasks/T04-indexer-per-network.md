# T04 — Indexer and DB per network

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T03, T08 (backfill rate and concurrency), T09 (attribute decoding, indexed flag)
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-indexer, branch feat/rabdi-indexer (from T03's merged tip; created at release; never push)
- **Port:** 3123

## Inputs
- **A11 owner decision: backfill keyed + public in parallel** (keyed 400 calls/s + public 150 calls/s, each with its own limiter and Retry-After back-off; keyed only when one endpoint fails or no key). T08 (docs/rabdi-rate-spike.md) measured keyed only as: 20-call batches at 400 calls/s, honour `Retry-After`, watch `Arkiv-Quota-Used-Percent`; full backfill ~75 min. Public endpoint stays the fallback without a key (200 calls/s budget)
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- T01 spike (how Rabdi can be read), T03 network layer; packages/indexer, packages/db

- From T09 (merged, see tasks/T09-rabdi-decode.md Handoff): pass `format: network.id` to `createEnricher`; for Rabdi map SDK 1.0 `getEntity` rows (indexed flag, `bytes` attrs) in `stateFromSdk` or skip the current-state read; the indexer migration (`Attribute.indexed`) must run before a new app build on an existing DB.

## Milestones
- [x] History-status contract (A09): export `historyStatus(network)` from `packages/db` (or core), returning `{ state: "complete" | "loading" | "not-built", percent?: number, oldestBlock?: bigint }` from the per-network sync state. T05 (Coder2) builds the UI against this signature; if you need to change it, say so in your Progress log and tell the Orchestrator first
- [x] One index per network (separate DB per network or a network key; pick and justify); chain-id/genesis guard per network
- [ ] Rabdi reader per T01; `pnpm index --network <n>` (and both); decode progress, fees and aggregates per network where T01 says possible
- [ ] Tests: Tiramisu fixtures unchanged and green; Rabdi fixture recorded from the public endpoint

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] Existing Tiramisu index keeps working without a rebuild, or a documented one-command migration
- [ ] pnpm test, typecheck, build green
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:22:55Z claimed by arkiv-agent_coder_claude-code_opus-5.5-extra; worktree did not exist at claim, so I created it (feat/rabdi-indexer from main 36d80a7, which holds T03, T08, T09 merged).
- 2026-12-04T17:27:44Z recoverable interruption (usage limit), WIP commit on this branch. Done: db per network (DATABASE_URL_RABDI, data/arkiv-agent-rabdi.db; Tiramisu path unchanged), activeNetwork/withNetwork/setDefaultNetwork, historyStatus(network) with the exact A09 signature (packages/db/src/history.ts), migration 20261204190000_history_complete, core ClientOptions.batch, indexer lanes.ts (A11 keyed+public), walk.ts (block+receipt walk), reader.ts (tiramisu/rabdi readers, hot-window fallback), sync.ts on ChainReader, setup.ts. Remaining: rewrite cli.ts onto indexerSetup (+ --network both via two child processes), migrate(network) in lock.ts (pass DATABASE_URL), fees.ts/verify.ts --network, tests (lanes, walk vs rabdi fixture, historyFromCursor, sync), typecheck/build/test, live Rabdi smoke, feedback log entry, Handoff. Typecheck currently fails in cli.ts (expected until rewritten). Not pushed.
- 2026-12-04T20:21:22Z resumed. M1 historyStatus(network) in packages/db/src/history.ts, A09 signature unchanged (block range for the banner: readCursor(readDb(network))). M2 separate SQLite per network (Tiramisu path unchanged, Rabdi DATABASE_URL_RABDI), chain-id + genesis guard per network, migrate per network. CLI rewired (--network rabdi|tiramisu|both), fees/verify --network. typecheck green, 686/686.

## Handoff


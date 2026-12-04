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
- [x] Rabdi reader per T01; `pnpm index --network <n>` (and both); decode progress, fees and aggregates per network where T01 says possible
- [x] Tests: Tiramisu fixtures unchanged and green; Rabdi fixture recorded from the public endpoint

## Acceptance criteria
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] Existing Tiramisu index keeps working without a rebuild, or a documented one-command migration
- [x] pnpm test, typecheck, build green
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:22:55Z claimed by arkiv-agent_coder_claude-code_opus-5.5-extra; worktree did not exist at claim, so I created it (feat/rabdi-indexer from main 36d80a7, which holds T03, T08, T09 merged).
- 2026-12-04T17:27:44Z recoverable interruption (usage limit), WIP commit on this branch. Done: db per network (DATABASE_URL_RABDI, data/arkiv-agent-rabdi.db; Tiramisu path unchanged), activeNetwork/withNetwork/setDefaultNetwork, historyStatus(network) with the exact A09 signature (packages/db/src/history.ts), migration 20261204190000_history_complete, core ClientOptions.batch, indexer lanes.ts (A11 keyed+public), walk.ts (block+receipt walk), reader.ts (tiramisu/rabdi readers, hot-window fallback), sync.ts on ChainReader, setup.ts. Remaining: rewrite cli.ts onto indexerSetup (+ --network both via two child processes), migrate(network) in lock.ts (pass DATABASE_URL), fees.ts/verify.ts --network, tests (lanes, walk vs rabdi fixture, historyFromCursor, sync), typecheck/build/test, live Rabdi smoke, feedback log entry, Handoff. Typecheck currently fails in cli.ts (expected until rewritten). Not pushed.
- 2026-12-04T20:21:22Z resumed. M1 historyStatus(network) in packages/db/src/history.ts, A09 signature unchanged (block range for the banner: readCursor(readDb(network))). M2 separate SQLite per network (Tiramisu path unchanged, Rabdi DATABASE_URL_RABDI), chain-id + genesis guard per network, migrate per network. CLI rewired (--network rabdi|tiramisu|both), fees/verify --network. typecheck green, 686/686.
- 2026-12-04T20:29:33Z M3+M4 done. Live Rabdi smoke on a scratch DB: 36,500 blocks over two runs (resume OK, lock released), ~265 blocks/s at 550 calls/s keyed+public, no 429; live getLogs vs walk identical (5/5 events); decode 100/100 with indexed flags; --network both runs both. Hot window now <200 blocks (F12). 704/704, typecheck, build green.
- 2026-12-04T20:29:44Z notify intent: event review, candidate 402a41c (board 9859e4e), recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified via ak-orch.sh), route ak-nudge.sh send, attempt 1, state pending.
- 2026-12-04T20:29:50Z notify result: queued (watcher live), message 510552C7-EA46-4B04-938E-73D42AE7FF9C. Queued is not delivery; pickup is the board.

## Handoff

**What changed (branch `feat/rabdi-indexer`, worktree `~/dev/worktrees/arkiv-agent-rabdi-indexer`):**
- `packages/db`: one SQLite file per network. Tiramisu keeps `DATABASE_URL` / `data/arkiv-agent.db` (no rebuild); Rabdi uses `DATABASE_URL_RABDI` / `data/arkiv-agent-rabdi.db`. Calls without a network read `activeNetwork()`: `withNetwork(id, fn)` (AsyncLocalStorage, for per-request use in the app) > `setDefaultNetwork` (the indexer's `--network`) > `"tiramisu"`, so app code is unchanged until T05. `readDb(network)` connections are keyed by file; `writeDescription(d, network?)` per network; `.env` loaded once per process.
- **A09 contract, unchanged signature:** `historyStatus(network)` in `packages/db/src/history.ts` returns `{ state: "complete" | "loading" | "not-built", percent?, oldestBlock? }`. `loading` has `percent` (indexed over head, floored, max 99) and `oldestBlock: 0n` (history is walked forward from genesis). For the banner's block range, T05 reads `readCursor(readDb(network))` (`indexedBlock`, `chainHead`). Completion is a new `SyncState.historyCompleteAtMs` column, set the first time a sync reaches the head.
- Migration `20261204190000_history_complete` (adds the column; marks an existing index with `indexedBlock > 0` complete). It runs automatically on the next `pnpm index` (the app must be stopped for that moment, as with every migration). `historyStatus` also reads an unmigrated old index as complete.
- `packages/indexer`: `ChainReader` (`reader.ts`) per network; `sync.ts` and `openChain` work on it, with a chain-id check against the network registry plus the genesis guard. Tiramisu: getLogs spans of 5,000, as before. Rabdi: getLogs only inside a 600-block hot window, otherwise (and on the `segment_range_of` error) a block-and-receipt walk (`walk.ts`, 20-call batches, housekeeping `execute([])` skipped) over a lanes pool (`lanes.ts`, A11: keyed 400 + public 150 calls/s, `Retry-After` pause per lane, a failing lane rests and its work moves). Spans 500 blocks, 6 read ahead. `setup.ts` wires each network; `--network rabdi|tiramisu|both` (default `ARKIV_NETWORK`, else Rabdi); `both` = two child processes with prefixed output. `fees` and `index:verify` take `--network` (`verify --attrs` stays Tiramisu-only).
- `packages/core`: `ClientOptions.batch` (JSON-RPC batch size).
- `scripts/live.mjs` now runs `pnpm index --network both --watch`; `.env.example` and README list `DATABASE_URL_RABDI`, `ARKIV_NETWORK`, `ARKIV_RABDI_KEYED_RPS`, `ARKIV_RABDI_PUBLIC_RPS`.
- `arkiv/arkiv-feedback.md`: F12 (hot window below 200 blocks today; its error is a retryable -32603).

**How to verify:** `./node_modules/.bin/vitest run` (704, base 686: +18 in `db/test/history.test.ts`, `indexer/test/{lanes,walk,sync}.test.ts`; the walk test replays the T09-recorded public-endpoint Rabdi fixture as blocks and receipts and gets exactly `toEvents(fixture.logs)`), `npx -y pnpm@11.1.2 -r typecheck`, `-r build`. Live: `DATABASE_URL_RABDI=file:/tmp/r.db pnpm index --network rabdi` (stop it any time; re-run resumes).

**Deviations and flags:**
- `pnpm index` with no flag now indexes Rabdi (owner default), while app readers still default to the Tiramisu file until T05 scopes requests with `withNetwork`. `pnpm live` indexes both, so the app keeps a fresh Tiramisu index meanwhile. On a fresh machine that starts the first Rabdi backfill (measured ~1.5 h with a key, ~2 calls/block, more than the spike's 75 min estimate).
- No current-state (`getEntity`) reads on Rabdi: heavily patched entities (>25 patches) keep their create's attributes. T09 allowed this.
- No existing Tiramisu index on this machine, so the migration was verified on a test DB built from the pre-T04 migrations, not on a real index.
- I created the worktree myself (it did not exist at claim).
- Merging into main: `arkiv/arkiv-feedback.md` conflicts with main's F10/F11 (both are appends; keep both, F12 after F11). Nothing else conflicts (`git merge-tree` against main 74a9da2).
- Never pushed.


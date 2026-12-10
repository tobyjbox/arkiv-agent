# T01 — Rabdi walk: skip receipts for blocks whose logsBloom rules out registry logs

- **Persona:** coder
- **Model tier:** standard
- **Depends on:** —
- **Workspace:** branch feat/rabdi-receipt-skip, worktree ~/dev/worktrees/arkiv-agent-rabdi-receipt-skip (created by the orchestrator from main); push this branch only

## Inputs
- PLAN.md Research. Code: `packages/indexer/src/walk.ts` (`walkEvents`, `BlockReader`), `reader.ts`, `lanes.ts`, `setup.ts`. Background: `docs/rabdi-spike.md`, `docs/rabdi-rate-spike.md`, feedback F01, F19.
- **Live import running:** the orchestrator is running a full Rabdi + Tiramisu re-import from the main checkout at 670 calls/s, which uses the whole Rabdi rate limit (keyed 500/s, public 200/s per the spike). Rate limits are shared, so:
  - code, unit tests and small samples (a few hundred blocks at <=20 calls/s) can start now;
  - full-budget benchmarks wait until the board's Notes say "Rabdi replay done" (orchestrator posts it; ETA about 13:00 UTC).

## Milestones
- [x] Count first: on a sample range, how many non-housekeeping transactions sit in blocks whose bloom lacks the registry address (the saving's upper bound); report it before building
- [x] Skip: use the block's `logsBloom` (registry address, and the entity event topics if it helps) to skip receipt reads for those blocks; keep the housekeeping filter; no false negatives (bloom semantics), documented in code
- [x] Equivalence: identical events and inputs with and without the skip on a fixed range (>=10,000 blocks incl. 300,000-309,999), plus unit tests for the bloom check
- [x] Measure: calls per 10,000 blocks and blocks/s before and after at the same budget, raw data in `docs/perf/rabdi-receipt-skip-2026-12-10.jsonl`, summary in the handoff
- [x] Gate green (unit, typecheck, build)

## Acceptance criteria
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>, format in that file)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or the live index files in `data/`; use a scratch DATABASE_URL for runs
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T13:11:46Z Count (7 ranges x 200 blocks at 50k, 300k, 600k, 900k, 1.2M, 1.5M, 1.75M; keyed lane at 8 calls/s, as the public lane was saturated by the import): 59 of 1,042 non-housekeeping transactions sit in blocks whose bloom lacks the registry address or every entity event topic (5.7%), all of them receipts with no registry log (0 false negatives). Uneven: dense 300k range 2/810 (0.25%), 600k 52/147 (35%). Expect a small saving on the T09 range; the gain is in sparse stretches.
- 2026-12-10T13:11:46Z Skip built: bd6b7b1 on feat/rabdi-receipt-skip (pushed). Bloom check (registry AND any entity topic; missing bloom reads all), unit tests incl. a real Rabdi block bloom, bench script for equivalence and calls/s. Unit 925, typecheck, build green. Full-budget runs wait for the board note "Rabdi decode done".
- 2026-12-10T13:42:31Z Equivalence + measure at 670 calls/s on 300,000-309,999 and 600,000-609,999: identical events and inputs (20/20 spans each). 27efb31 pushed. Handoff below; row -> review.
- 2026-12-10T13:42:31Z NOTIFY intent: T01 review candidate=27efb311ccfe64114d3c60c25ff44f20a70efc9e -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh --kind review (route per dispatch); attempt 1, result recorded below.

## Handoff

**Candidate:** `27efb311ccfe64114d3c60c25ff44f20a70efc9e` on `feat/rabdi-receipt-skip` (pushed; worktree ~/dev/worktrees/arkiv-agent-rabdi-receipt-skip). Commits: bd6b7b1 (skip, tests, bench), 27efb31 (measurements, F20).

**What changed**
- `packages/indexer/src/bloom.ts` (new): `bloomBits`, `inBloom`, `mayHoldEntityEvents(logsBloom)`: true unless the bloom lacks the registry address or every entity event signature; a missing or malformed bloom returns true (reads all). Bloom semantics documented at the top: no false negatives.
- `packages/indexer/src/walk.ts`: `BlockReader.getBlock` now types `logsBloom`; `walkEvents(lanes, from, to, { batch, bloomSkip = true })` reads receipts only for blocks that may hold entity events. Housekeeping filter kept. Callers unchanged (`reader.ts` uses the default).
- Tests: `test/bloom.test.ts` (real Rabdi block 300,001 bloom bit for bit; rule-out cases; unreadable bloom), `test/walk.test.ts` (blocks now carry blooms and a log-less transfer; with/without skip identical, fewer receipts), `test/helpers.ts` `bloomOf`.
- `scripts/bench/rabdi-receipt-skip.ts`: walks a range with and without the skip at the indexer's lanes, span (500) and lookahead (6), counts calls, compares results span by span, appends JSONL.
- `arkiv/arkiv-feedback.md`: F20 (bloom reliable but undocumented; housekeeping tx undocumented).

**Results** (670 calls/s: keyed 480 + public 190; raw data `docs/perf/rabdi-receipt-skip-2026-12-10.jsonl`)

| Range | Calls off -> on | Receipts off -> on | Blocks/s off -> on | Identical |
|---|---|---|---|---|
| 300,000-309,999 | 57,841 -> 57,613 (-0.4%) | 47,841 -> 47,613 | 115.8 -> 116.2 | yes, 20/20 spans |
| 600,000-609,999 | 23,422 -> 16,428 (-30%) | 13,422 -> 6,428 | 286 -> 408 (+42%) | yes, 20/20 spans |

Plainly: almost nothing on the dense T09 range (nearly every transaction there writes entities), a real gain in sparser stretches. Count-first sample over 7 ranges: 5.7% of non-housekeeping transactions skippable overall.

**How to verify:** `pnpm test` (925 pass), `pnpm typecheck`, `pnpm build` in the worktree; bench: `pnpm --filter @arkiv-agent/indexer exec tsx --env-file=<.env> ../../scripts/bench/rabdi-receipt-skip.ts 600000 10000` (exits 1 if any span differs).

**Deviations / notes**
- Receipt count on 300,000-309,999 is 47,841 here vs 39,036 in F19 / PLAN (T09 sample). Same blocks; I did not chase the difference (likely how T09 counted housekeeping). Flagging, not changing.
- The JSONL holds an extra first 300k run (two lines, no verdict): its whole-range comparison overflowed V8's string limit; the bench now compares per span and the rerun has the verdict.
- No DB used by the bench, so no scratch DATABASE_URL was needed; live indexers, :3101 and `data/` untouched. No new dependencies.
- Board and task-file commits are on main locally (5ecf8f9, 48edad6, this one), not pushed: the grant pushes the task branch only.


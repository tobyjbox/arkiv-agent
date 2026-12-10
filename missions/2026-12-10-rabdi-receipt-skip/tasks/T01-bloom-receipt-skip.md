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
- [ ] Count first: on a sample range, how many non-housekeeping transactions sit in blocks whose bloom lacks the registry address (the saving's upper bound); report it before building
- [ ] Skip: use the block's `logsBloom` (registry address, and the entity event topics if it helps) to skip receipt reads for those blocks; keep the housekeeping filter; no false negatives (bloom semantics), documented in code
- [ ] Equivalence: identical events and inputs with and without the skip on a fixed range (>=10,000 blocks incl. 300,000-309,999), plus unit tests for the bloom check
- [ ] Measure: calls per 10,000 blocks and blocks/s before and after at the same budget, raw data in `docs/perf/rabdi-receipt-skip-2026-12-10.jsonl`, summary in the handoff
- [ ] Gate green (unit, typecheck, build)

## Acceptance criteria
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>, format in that file)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or the live index files in `data/`; use a scratch DATABASE_URL for runs
- [ ] Never run `playwright install`

## Progress log

## Handoff

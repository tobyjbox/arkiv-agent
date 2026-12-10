# T02 — Indexer: Sorbet events on the logs path

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch feat/sorbet-indexer, worktree ~/dev/worktrees/arkiv-agent-sorbet-indexer (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Indexer setup for Sorbet by capability flags (Tiramisu reader, SDK 0.8.1, Tiramisu attr format), DB file, chain guard
- [ ] `verify --attrs` and a recorded Sorbet fixture with tests
- [ ] Events backfill of the load-generator stream on a scratch DB, timings in the handoff
- [ ] `data/run/start.sh`-ready command line for a Sorbet indexer (document it; don't start it)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

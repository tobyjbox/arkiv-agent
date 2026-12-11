# T14: Seeded catalogue and dataset copy from QA T04 (C5, D4)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T06, T07 (merged)
- **Workspace:** branch feat/sorbet-seeded-copy, worktree ~/dev/worktrees/arkiv-agent-sorbet-seeded-copy (created by the orchestrator from main 141b8e1); push this branch only

## Inputs
- QA verdict: `missions/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff; checklist `docs/sorbet-acceptance.md` (C5, D4, §6).
- File ownership: you own catalogue rows/badges, the dataset page and Insights copy. T13 (coder2, in parallel) owns packages/decode, components/decode, app/api/decode.

## Milestones
- [ ] C5: seeded datasets show "Seeded at genesis" for last write in catalogue rows and dataset header, never "Quiet 43 d" or a Quiet badge (match Ask's "At genesis" / "Never")
- [ ] D4: dataset page Activity on a seeded dataset says seeded records have no write events, instead of the 7-day "no writes" line
- [ ] Copy: catalogue strip says "written records" for the 60/60 decoded figure; Insights retention line: check which network really has cohort data (Rabdi or Tiramisu) and fix whichever of the copy or checklist §6 is wrong
- [ ] Tests for each fix

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [ ] Never run `playwright install`

## Progress log

## Handoff


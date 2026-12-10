# T04 — QA: Sorbet acceptance checklist + three-network regression

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T02, T06, T11
- **Workspace:** branch qa/sorbet, worktree ~/dev/worktrees/arkiv-agent-sorbet-qa (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Run `docs/sorbet-acceptance.md` against a scratch stack built from main (all Must checks)
- [ ] Regression on Rabdi and Tiramisu (unit, e2e)
- [ ] Findings as specific rows in the handoff; screenshots of Sorbet catalogue and Decode universe

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

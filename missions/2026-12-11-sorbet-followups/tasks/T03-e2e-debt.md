# T03: e2e debt: decode strict-mode, price-chart live price

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch test/e2e-debt, worktree ~/dev/worktrees/arkiv-agent-e2e-debt (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T03 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff.

## Milestones
- [ ] decode.e2e.ts:52 strict-mode fix; price-chart.e2e.ts:30 made deterministic (mock the price fetch in the test)
- [ ] Full e2e green on a scratch stack and against :3101 (E2E_REUSE_SERVER=1)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log

## Handoff


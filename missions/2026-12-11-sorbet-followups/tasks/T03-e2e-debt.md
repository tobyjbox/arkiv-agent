# T03: e2e debt: decode strict-mode, price-chart live price

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch test/e2e-debt, worktree ~/dev/worktrees/arkiv-agent-e2e-debt (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T03 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff
**Candidate 6f8a5b6 on branch test/e2e-debt (pushed). Test-only change; no app code touched.**

- `e2e/decode.e2e.ts:71`: `#main [aria-live=polite]` matched two regions since catalogue pagination (d33bdde) added "Page 1 of N". Now `#main p.sr-only[aria-live=polite]`, the catalogue's announcer.
- `e2e/price-chart.e2e.ts:46`: the route stub mocks `/api/glm-history`, but the server-rendered live "now" price is appended, so the 30-day axis runs past the fixture's last day and hovering the middle found no point. The test now focuses the chart and presses Home (the chart's own keyboard reading), which lands on the fixture's first close ($0.1000, 30 Sept) whatever the live price is.

**Checks**
- Gate: typecheck OK, unit 995/995, build OK.
- Full e2e against :3101 (`E2E_REUSE_SERVER=1`): **77/77**.
- **Deviation:** full e2e on a scratch server (`PORT=3197`, worktree build, no index) gives 18 passed / 59 failed. The scratch server has no `data/` index, so the data-dependent specs can't render; it failed the same way before this change (T04 run). A green scratch run needs a scratch index, which T03 can't build without touching indexers. Treat :3101 as the evidence.
- No dependencies, no Arkiv friction, nothing on :3101 or in `data/` changed..

## Milestones
- [x] decode.e2e.ts:52 strict-mode fix; price-chart.e2e.ts:30 made deterministic (mock the price fetch in the test)
- [ ] Full e2e green on a scratch stack and against :3101 (E2E_REUSE_SERVER=1)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-11T10:34:38Z QA (arkiv-agent_QA_claude-code_opus-5.5-low): both tests fixed on test/e2e-debt 6f8a5b6; gate and full e2e on :3101 green. Handoff text follows the review flip in bf6ec7e.

## Handoff


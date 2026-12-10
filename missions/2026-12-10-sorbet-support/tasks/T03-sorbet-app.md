# T03 — App: Sorbet as a third network (switcher, Ask, snippet, copy)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch feat/sorbet-app, worktree ~/dev/worktrees/arkiv-agent-sorbet-app (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Three-way switcher and network-scoped routes per design/08 and design/11
- [ ] Ask on Sorbet (0.8 runner, Tiramisu rules), SDK snippet, financials rule, first-run and page copy by flags
- [ ] Exact vs sampled tags and the summary/seeded labels from design/11 wired where data exists today
- [ ] e2e for the switcher on three networks (no `playwright install`)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

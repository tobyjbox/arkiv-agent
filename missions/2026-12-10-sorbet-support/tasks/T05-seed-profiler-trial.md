# T05 — Seed profiler trial: one partition end to end, parallel page rate

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T01
- **Workspace:** branch feat/seed-profiler, worktree ~/dev/worktrees/arkiv-agent-seed-profiler-trial (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Profiler for one partition (`kind = str('compilation')`): counts, top-20 value distributions, key-ref edges; facet rows (E) for that partition
- [ ] Page rate with 1, 4 and 8 parallel readers; profile and facet sizes
- [ ] Estimate full run time and size; report in the handoff (no owner gate, per A53)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

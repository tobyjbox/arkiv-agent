# T12 — App: seeded/summary UI states on Sorbet (split from T06)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T05 (profile shape in `packages/indexer/src/seed/profile.ts`)
- **Workspace:** branch feat/seeded-ui, worktree ~/dev/worktrees/arkiv-agent-seeded-ui (created by the orchestrator from main); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable locally, summary form OK.
- `design/11-sorbet-summary.md`; `docs/sorbet-acceptance.md`; your T03 handoff ("Not done here").
- **File ownership vs T06 (coder, in parallel):** T06 owns the profiler, profile file loading, catalogue data source, facet table and live record/dataset pages. You own shell, Insights, Financials, Ask copy and shared presentational pieces. Read the profile through one small typed accessor (e.g. `lib/seed-summary.ts` returning the T05 profile shape or null); agree its name with coder via the board Notes if you need to, and stub it until T06 wires it.

## Milestones
- [ ] Strip states "summary built" / "importing" / "missing"; "How this works" popover; summary progress in the sync indicator (design/11 §5)
- [ ] Insights genesis marker and caption; Financials "No fees on seeded data" note
- [ ] Exact vs sampled tags (with sample size) and the "Seeded" tag as reusable components; real counts in the strip and Ask copy when a profile exists
- [ ] Ask 504 second action ("Ask about the latest block instead"); tests

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log

## Handoff

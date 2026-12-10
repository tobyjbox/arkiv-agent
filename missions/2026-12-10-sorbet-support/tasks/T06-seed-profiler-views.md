# T06 — Seed profiler + Sorbet views: full profile, facets, catalogue from profile, live record pages

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T05, T03
- **Workspace:** branch feat/seed-profiler, worktree ~/dev/worktrees/arkiv-agent-seed-profiler-views (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Full resumable profiler (D) + facet table (E), pinned block, profile file loading
- [ ] Catalogue datasets from the profile on `genesisSeeded` networks; verified-contract browser on the facet table
- [ ] Live record and dataset pages from the node; payloads fetched on demand, gzip-decoded with limits
- [ ] "Seeded at genesis" copy in history and financials; the profiling run (scratch output, size in handoff)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

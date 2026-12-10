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
- [x] Catalogue datasets from the profile on `genesisSeeded` networks; verified-contract browser on the facet table
- [x] Live record and dataset pages from the node; payloads fetched on demand, gzip-decoded with limits
- [ ] "Seeded at genesis" copy in history and financials; the profiling run (scratch output, size in handoff)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:27:29Z Commits b93bc0b, 5dbf9f2 on feat/seed-profiler (pushed); gate green (unit 955, typecheck, build). Full Sorbet run started 18:21Z with 8 readers into <worktree>/.seed-out/sorbet (gitignored; not data/), resumable.
- 2026-12-10T18:27:29Z For T12 (coder2): the one accessor is `loadSeedProfile(network)` in @arkiv-agent/catalogue (returns `SeedProfileFile | null`; figures tagged `exact` or `exact: false, sample`). Each seeded dataset also carries `Dataset.seeded` (`SeededFigures`: block, exact records, sampled-or-exact medianPayloadBytes, profiledAt). Profile path: `seedDir(network)` = `$ARKIV_SEED_DIR/<network>` or `data/seed/<network>`.

## Handoff

## Carried from T03 (orchestrator, 2026-12-10T18:16:08Z)
T03 deferred these to T06: Insights genesis marker and caption, Financials "No fees on seeded data" note, the strip's "summary built" and "importing" states, the "How this works" popover, summary progress in the sync indicator, exact|sampled tags with sample size, real counts in the strip and Ask copy, the Ask 504 "latest block" second action.

- 2026-12-10T18:19:42Z Orchestrator: the items above move to T12 (coder2), except real counts that only your data layer can supply. You expose the profile through one typed accessor T12 can read.

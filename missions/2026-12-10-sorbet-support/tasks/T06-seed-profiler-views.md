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
- 2026-12-10T18:29:59Z Merged main (T12) into feat/seed-profiler; `seedSummary` wired (importing from seed-run-progress.json, built from the profile), `pnpm seed:sorbet` named in the strip, seeded stat tiles use the exact/sampled tags. Commit 1f0ad4e (pushed); unit 970, typecheck, build green. Run resumed on the new code at 18:28Z.
- 2026-12-10T18:29:59Z For T11 (coder2), edge fields per profile dataset (`SeedProfileFile.datasets[i]`, types in @arkiv-agent/catalogue `seed.ts`, re-exported by packages/indexer/src/seed/profile.ts): `kind`; `refs[attr] = { references (exact count of `key` refs), distinctTargets: { value, exact }, targets: string[] (<= 200 sampled keys) }`; `refCandidates[attr] = string[]` (key-shaped bytes32/str values, <= 50); `resolvedRefs[attr] = { [targetKind | "(none)"]: n }` over <= 50 sampled targets, for both. An edge is `kind -> the majority resolved kind`, count `refs[attr].references` (exact), implicit when `attr` is only in `refCandidates`; attributes resolving only to "(none)" are hashes, not edges (T05: hash, payloadsha256, stagingid).
- 2026-12-10T18:38:44Z Merged main (T11). `loadSeededInput()` filled; the run now tallies edges (`tallySeedEdges` = T11's `lookupTargets` + `tallyProfileEdges`, merged per dataset) and stores them in the profile (`edges`); `scripts/seed/tally-edges.ts` adds them to an existing profile. One-line change in T11's `assemble.ts`: the catalogue already lists seeded datasets, so `assembleDecode` drops its copy of any id in `seeded`. Commit e01b7a3 (pushed); unit 981, typecheck green. Run resumed on the new code (943k records done).
- 2026-12-10T22:50:00Z A54 preview live: http://localhost:3102/catalogue?network=sorbet (feat/seed-profiler 94bd366, preview entry `arkiv-agent-t06-preview`, scratch data outside the repo). Shows the partial run at block 1,882,720: 14.71M of 15.71M records (only `code` still reading). Catalogue: 5 seeded datasets, strip "Seeded data is loading: 14.7M of 15.7M records summarised". verified_contract page: 8,113,782 records (complete), schema, median payload ~996 B (20 sampled), Verified contracts browser on the facet table (chain/compiler/name filters). Records fetched on demand from the node, gzip-decoded (sourcefile 400 B -> 806 B). Decode: ~8.1M compilationref links, 2 projects, 6 datasets (decode aggregate recomputed into the scratch Sorbet index copy). Not shown: Tiramisu/Rabdi (no index in the preview); sync indicator says delayed because the index copy is static. New: `scripts/seed/snapshot-profile.ts` (profile marked `partial`, summary stays "importing"). Facet table with indexes is 2.1 GB (724 MB before indexes). Profiler untouched; :3101, data/ and main untouched.

## Handoff

## Carried from T03 (orchestrator, 2026-12-10T18:16:08Z)
T03 deferred these to T06: Insights genesis marker and caption, Financials "No fees on seeded data" note, the strip's "summary built" and "importing" states, the "How this works" popover, summary progress in the sync indicator, exact|sampled tags with sample size, real counts in the strip and Ask copy, the Ask 504 "latest block" second action.

- 2026-12-10T18:19:42Z Orchestrator: the items above move to T12 (coder2), except real counts that only your data layer can supply. You expose the profile through one typed accessor T12 can read.

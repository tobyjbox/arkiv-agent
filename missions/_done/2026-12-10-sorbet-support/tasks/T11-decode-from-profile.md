# T11 — Decode universe view from the profile

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T05 (rewired by orchestrator; edge tally comes from T06, agree the shape in board Notes)
- **Workspace:** branch feat/decode-profile, worktree ~/dev/worktrees/arkiv-agent-decode-from-profile (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] `assembleDecode` profile input (datasets with precomputed edges)
- [x] Profiler edge tally with distinct-target resolution and implicit-ref sampling (with T06 if simpler)
- [x] Node-backed record cloud on `genesisSeeded` networks; caption copy per design/11
- [x] Tests; Decode on Rabdi and Tiramisu unchanged

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:26:33Z claimed (board f98722e on feat/decode-profile).
- 2026-12-10T18:36:34Z impl 50419ca; gate green: vitest 102 files / 972 tests, tsc (core, decode, indexer, app), next build; e2e `network.e2e.ts` 12/12 and `decode.e2e.ts` 4/4 (Chrome, sandbox on) against my own server on :3197 with scratch indexes. Real-data checks on Sorbet below. Nothing under `data/`, no indexer, no :3101 touched.

## Handoff
**Contract for T06** (no board Note needed; it's in code):
- `packages/decode/src/seeded.ts` `loadSeededInput(): SeededInput | null` is a stub returning null. T06 replaces its body to return `{ datasets, edges, traced }`:
  - `datasets`: the seeded datasets in the catalogue's `Dataset` shape (the same ones T06 builds for the catalogue) plus `examples` (up to 10 record keys; the T05 profile keeps 3)
  - `edges`: from `tallyProfileEdges`
  - `traced`: false only if the profile holds no reference data at all
- `decodeAggregates()` calls it, so the indexer's aggregates run picks it up with no other change.
- Edge tally, run once after the profiling pass (it needs the node), with the result stored next to the profile: `found = await lookupTargets(client, "sorbet", edgeLookupKeys(profiles), pinnedBlock)` (`packages/indexer/src/seed/targets.ts`), then `tallyProfileEdges(profiles, found, schemaSig => datasetId)`.

**What changed** (impl 50419ca, branch feat/decode-profile):
- **assembleDecode:** an optional `seeded` input.
  - Seeded datasets join the catalogue's; on such a network the load generator stays on the map as its own hub (design/11). Without `seeded`, nothing changes (test).
  - Seeded nodes get `seeded: true` and `lastWriteBlock: 0`, and a project is seeded when all its datasets are.
  - Seeded projects get the traits "Seeded at genesis · Records never expire · One owner", plus "about N links …, from a sample".
  - `Decode.seeded` carries the dataset count, `traced`, `sampledRefs` and the example keys.
- **Edge tally:** `RefEdge.sample` marks estimated edges.
  - A `key` attribute's references are split by its looked-up distinct targets; a target missing from the node counts as broken.
  - A key-shaped `str`/`bytes32` attribute is a link only when some sampled values are records on the node; unknown values are left out as hashes, as `inferLinks` does.
- **Key lookup:** `core` `keysQuery()` builds `$key = key(0x…) OR …`, with typed literals and OR, the grammar the 0.8 nodes take, and owner/attributes only, so no payloads.
- **Map:**
  - hover: "dataset · N records · seeded at genesis", and "records" rather than "live records" for seeded projects
  - seeded projects at the oldest depth
  - intro: "Tracing record links N links · from a sample", or "Record links · not traced on seeded data"
  - link tiles: "~" with the reason in their tooltip
  - Guide: "Seeded data is drawn from a summary." (plus "Record links aren't traced on it." when untraced)
- **Records:**
  - New route `/api/decode/records/[id]` reads a seeded dataset's example records live from the node: 15 s limit, no payloads, no node text or URL in errors, 404 off seeded networks.
  - Clicking a seeded dataset shows them in the cloud ("Reading sample records from Sorbet…", "N sample records", "Couldn't read records from Sorbet" with Retry) and in the records panel ("3 sample records of N seeded at genesis, read live from Sorbet"; failed with Retry; empty "No sample records stored").
  - Cloud hold and dissolve timing are unchanged.

**Real-data checks (Sorbet, 2026-12-10):**
- Profiled 2 pages each of `verified_contract` and `compilation`.
- 242 sampled keys looked up in 335 ms; the 8 found are all compilations.
- Tally: `verified_contract.compilationref → compilation`, 400 links, sample 8. None of the hash attributes (`abihash`, `payloadsha256`, `stagingid`, …) became links.
- Wrote that seeded input into a copied scratch Sorbet index and opened `/decode?network=sorbet`:
  - two hubs (Sourcify-style seeded, and the load generator)
  - intro "400 links · from a sample"; tiles "~400"
  - searching `verified_contract` shows the cloud "3 sample records" and a 3-row panel read live in ~110 ms, without payloads
- The project label in that scratch run was mine, for the check only; T06 decides the real grouping and naming.

**Not done / for T06 or later:**
- Opening a row's summary in the records panel still reads `/api/records/[key]` from the index, so on a seeded record it shows its failed state. Live record pages from the node are T06's; once they exist, point `RecordSummary` at them for seeded keys.
- The cloud shows the profile's examples (3 today, design says up to 10). T06 can keep 10 examples per dataset; nothing here caps below 10.
- "~0" shows on broken/cross-wallet tiles when the sampled estimate is zero. It is honest (an estimate), but QA may prefer a plain 0.
- Performance: dataset count is T06's grouping. The map draws datasets, not records, so it stays fine unless the grouping makes thousands of datasets; flag it then (design/11).

**Notes:** no new dependencies; no new Arkiv friction (Sorbet's query grammar, typed literals and `OR`/`AND` words, is what the SDK's `render` emits, and F24 already covers the docs gap).

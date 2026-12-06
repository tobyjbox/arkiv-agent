# T08 — Catalogue incremental refresh (A42)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T07 (Coder2's queue; no code dependency)
- **Workspace:** branch perf/catalogue-incremental, worktree ~/dev/worktrees/arkiv-agent-catalogue-incremental (from main when claimed; never push)

## Inputs
- d33bdde moved the catalogue rebuild into a worker per network; a stale snapshot still triggers a full rebuild (about 10.6 s on Rabdi before d33bdde).
- Handoff note: profile each stage, then use entity changes to update only the affected datasets once event coverage is proven. Compare against a full build across transfers, expirations, schema changes, rolling windows and cursor gaps.

## Milestones
- [x] Profile: time per stage of a full Rabdi and Tiramisu rebuild on a copied DB; say where the time goes
- [x] Event coverage: show which entity events (create, update, extend, transfer, delete, expire) the change feed carries and which it misses; say whether an incremental update can be exact
- [x] Prototype behind a flag: update only the affected datasets from entity changes since the snapshot's cursor, falling back to a full build on a gap or unknown event
- [x] Equivalence harness: incremental vs full build give identical output across transfers, expirations, schema changes, rolling windows and cursor gaps; timings before and after
- [x] Recommendation for the owner (ship, change or drop), with numbers. The flag stays off by default until the owner decides

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06 coder2: claimed (216e2a8). Copied the Rabdi and Tiramisu indexes with `sqlite3 .backup`; profiled; found the feed holes; prototyped behind `CATALOGUE_INCREMENTAL=1`; equivalence tests and a real-data harness on copies; gate green.

## Handoff

**Recommendation: ship it, as built (a stamp diff, not a change-feed cursor).** Turn on `CATALOGUE_INCREMENTAL=1` in the server env once you OK it; it stays off by default. On Rabdi, a refresh takes 1.3–2.4 s instead of about 12 s, and is identical to a full build in every scenario tried.

### Profile (copied DBs, warm, ms)
| Stage | Rabdi (223k records, 1,885 datasets) | Tiramisu (466 datasets) |
|---|---|---|
| Entity query | 254–1,521 | small |
| Attribute read and grouping | 2,705–3,568 (SQLite iteration about 2.8 s) | about 340 |
| `buildDatasets` | 5,109–5,641; `readBack` is about 90% of it (each shape-named dataset filters every live record) | about 195 |
| Load generators (cached 5 min) | 149–523 | 600–3,363 |
| Live counts | 75–627 | small |
| Names, hourly | about 0 | about 0 |
| **Total** | 9,079–10,743 | about 1,200 warm (4,300 cold) |

### Event coverage: the change feed can't drive an exact update
The `Change` table carries created, patched, extended, transferred, deleted, expired (written at expiry) and decoded, kept for 1,800 blocks (about 1 hour). It misses changes without a gap in `seq`, so a cursor can't detect them:
- **Catch-up spans:** the indexer writes feed rows only for blocks above `head − 1800`; a span that catches up more than that writes no rows for the older blocks.
- **Late decodes:** `decoded` rows are written at the transaction's block, so a decode (or re-decode) of a record whose last write is over an hour old is never announced, though its attributes change.
- **Changes with no event:** records leaving the 7-day history window, the rolling 24 h windows, and load-generator changes.

### What's built instead (exact by construction)
The refresh re-reads the catalogue's entity rows (about 0.4 s) with a **stamp**: owner, status, updatedAtBlock, expiresAt, contentType, payloadBytes, decodedBlock and schemaSig. Only the decode store writes `Attribute`, and every decode moves `decodedBlock`, so an unchanged stamp means an unchanged record. It re-reads attributes only for stamps that moved or new keys, and drops keys that left scope. It reuses a dataset's read-back unless a changed record (old or new version) falls in its project's base, the only records `readBack` reads. Everything else (`summarize`, label conflicts, names, counts, hourly) is recomputed, which is cheap. If the load-generator set changed, it does a full build. No feed, so gaps, catch-up and late decodes need no special case.
- `packages/db/src/catalogue-changes.ts`: `catalogueEntitiesStamped`, `catalogueAttributesByKeys`.
- `packages/catalogue/src/build.ts`: `buildDatasets(..., reuse?)` returns `readBacks`.
- `packages/catalogue/src/load.ts`: `build`, `refresh` and `finish` (shared); `rebuild` picks one. Flag off: the same queries and path as before. `catalogueBuilder()` is exported for tests.
- Works unchanged inside the per-network catalogue workers (d33bdde): they inherit the env and keep the snapshot for the process's life.

### Equivalence
- `packages/catalogue/test/incremental.test.ts` (9 tests, migrated temp DB): no change; a transfer; an expiry and a deletion; a schema change (re-decode); a new shape that changes another dataset's read-back; creates into a new project; a late decode the feed never announces; the windows moving (a record leaves the history window, hourly shifts); a catch-up span with many changes and an empty feed.
- Mutation checks: diffing by key instead of stamp fails 7 tests; reusing every read-back fails 5.
- Real-data harness (temp script, deleted) on `.backup` copies; each step compares the refresh with a fresh full build (`isDeepStrictEqual`, minus `syncedAt`):

| Step | Rabdi refresh / full (ms) | Tiramisu refresh / full (ms) | Equal |
|---|---|---|---|
| No change | 1,307 / 12,028 | 148 / 1,134 | yes |
| 10 s tick (1 create, head +5) | 2,288 / 12,560 | 138 / 1,136 | yes |
| 1 hour (300 creates, 16 patches, 19 extends, 12 expiries, 11 deletes, 5 transfers, head +1,800) | 1,738 / 12,331 | 213 / 1,198 | yes |
| Burst: 2,000 creates in the largest project | 2,416 / 11,551 | 167 / 1,220 | yes |

The real feed shows about 300 creates and 35 other changes per hour on Rabdi, so the 10 s tick is the common case.

### Costs and limits
- Flag on, the full build's entity query costs about 100–150 ms more (the stamp). The snapshot also keeps a stamp per record, an estimated 15–25 MB on Rabdi; the members themselves were already held.
- The first build per process is still full (about 10–12 s on Rabdi; 20.6 s cold on a loaded machine).
- A hand edit of `Attribute` that leaves `decodedBlock` alone would be missed until the next full build (process restart). Nothing in the repo does that.

### Follow-ups (not done here)
- Speed up the full build too: index live records by project base once, so `readBack` stops scanning every live record per dataset (about 4.9 s of the 5.5 s `buildDatasets`). It's exact and independent of this, and it helps cold starts.
- Feed only (affects the UI's live feed, not the catalogue): announce late decodes, and write feed rows for catch-up spans, if the feed should be complete.

### Checks
- No new dependencies; lockfile untouched.
- No Arkiv friction found (the holes are in our indexer), so no `arkiv-feedback.md` entry.
- No :3140 or live index touched; experiments ran on `.backup` copies, all deleted.
- Gate: `pnpm -r typecheck` clean; `pnpm test` 89 files and 886 tests pass, plus the 9 new.

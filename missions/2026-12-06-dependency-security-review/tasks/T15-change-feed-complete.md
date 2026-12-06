# T15 — Live change feed: announce late decodes and catch-up spans (A45)

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T13 (Coder's queue; no code dependency)
- **Workspace:** branch feat/change-feed-complete, worktree ~/dev/worktrees/arkiv-agent-change-feed-complete (from main when claimed; never push)

## Inputs
- Owner (A45): implement T08's follow-ups. T08 found the `Change` table (kept 1,800 blocks) misses changes without a gap in `seq`: (a) the indexer writes feed rows only for blocks above `head − 1800`, so a catch-up span longer than that writes none for older blocks; (b) `decoded` rows are written at the transaction's block, so a decode or re-decode of a record last written over an hour ago is never shown in the feed.
- The feed drives the UI's live feed, not the catalogue (T08 no longer reads it). T10 profiled feed polling (docs/perf/feed-polling.md): keep its costs.

## Milestones
- [ ] Late decodes: a decode or re-decode writes a feed row at the block it is written (or otherwise surfaces in the live feed within the retention window), without duplicating rows for fresh decodes
- [ ] Catch-up spans: decide with numbers whether to write rows for blocks older than `head − 1800` (they would be pruned at once) or write one summary row per span; implement the choice and say why in the handoff
- [ ] UI: the live feed shows the new rows sensibly (late decode labelled as such; a catch-up summary readable); no change to freshness or the decode grace period
- [ ] Tests on a migrated temp DB; feed read timings vs T10's baseline; gate green
- [ ] Say in the handoff whether the indexers must be restarted to take effect (restarting them needs the owner's OK)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log

## Handoff

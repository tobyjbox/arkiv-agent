# T15 — Live change feed: announce late decodes and catch-up spans (A45)

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T13 (Coder's queue; no code dependency)
- **Workspace:** branch feat/change-feed-complete, worktree ~/dev/worktrees/arkiv-agent-change-feed-complete (from main when claimed; never push)

## Inputs
- Owner (A45): implement T08's follow-ups. T08 found the `Change` table (kept 1,800 blocks) misses changes without a gap in `seq`: (a) the indexer writes feed rows only for blocks above `head − 1800`, so a catch-up span longer than that writes none for older blocks; (b) `decoded` rows are written at the transaction's block, so a decode or re-decode of a record last written over an hour ago is never shown in the feed.
- The feed drives the UI's live feed, not the catalogue (T08 no longer reads it). T10 profiled feed polling (docs/perf/feed-polling.md): keep its costs.

## Milestones
- [x] Late decodes: a decode or re-decode writes a feed row at the block it is written (or otherwise surfaces in the live feed within the retention window), without duplicating rows for fresh decodes
- [x] Catch-up spans: decide with numbers whether to write rows for blocks older than `head − 1800` (they would be pruned at once) or write one summary row per span; implement the choice and say why in the handoff
- [x] UI: the live feed shows the new rows sensibly (late decode labelled as such; a catch-up summary readable); no change to freshness or the decode grace period
- [x] Tests on a migrated temp DB; feed read timings vs T10's baseline; gate green
- [x] Say in the handoff whether the indexers must be restarted to take effect (restarting them needs the owner's OK)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06T17:27Z claimed (coder_claude-code_opus-5.5-med); worktree at main 9f3b4d9.
- 2026-12-06T18:00Z implementation cf636c0; gate green apart from the two known e2e baseline failures.
- 2026-12-06T17:45:02Z review 3/3: candidate 82feafd, board 7f820d8.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 7f820d8). Result: queued, watcher live, message 08EB169B; pickup via the board.

## Handoff

**What changed** (branch feat/change-feed-complete, commit cf636c0). No schema migration: summary rows keep their numbers in `entityKey`.

- **Late decodes** (`packages/db/src/decode-store.ts`, `packages/indexer/src/enrich.ts`):
  - A decode whose data block (last patch or create) is at or below the feed floor writes a `decoded-late` row at the block it is decoded: floor + window, the indexed block.
  - Fresh decodes keep their `decoded` row at the data block. One row per decode, never both; the existing unique key still dedupes repeats in a block.
  - A decoder batch with more than `LATE_DECODE_ROWS_MAX` (50) late decodes writes one `decoded-late-batch` row (`<records>:<first key>`) instead. Reason: on 2026-12-05 the first Rabdi build decoded up to ~20,700 records a minute with 183k queued. That would have been tens of thousands of rows an hour, and every poll over `FEED_MAX_CHANGES` (2,000) is a reset anyway.
  - In steady state late decodes are rare. A re-decode runs 150 blocks after a patch, so its data block is inside the window. Late rows come from backlogs: a stopped indexer or the load-generator sample.
- **Catch-up spans** (`packages/db/src/index-store.ts`). **Choice: one summary row per catch-up, not per-change rows.** The numbers:
  - Rabdi makes ~92k feed-relevant events a day: 17.2k creates, 13.7k patches, 61.2k expiries, 0.3k deletes (2.5k rows in today's 1-hour window).
  - Rows for blocks at or below `head − 1800` are pruned in the same `applySpan` transaction that would write them. Even kept, any gap over 2,000 rows resets clients.
  - So per-change rows cost writes and show nothing. Instead one `caught-up` row (`<from>..<to>:<changes>`) covers the hidden part. It is extended span by span while a catch-up runs (found by its end block = this span's start − 1), so a day-long catch-up is a single row.
  - The count is events plus expiries in the hidden blocks.
  - The row sits at the head being caught up to (floor + 1800), so it stays in the feed for the window's length.
- **API** (`packages/db/src/feed.ts`):
  - New kinds: `decoded-late`, `decoded-late-batch`, `caught-up`.
  - Summary rows come back with an empty `entityKey` and `owner`, plus `count` (and `fromBlock` and `toBlock` for a catch-up), via `parseSummary`.
  - Polling cost is unchanged: one regex per summary row returned.
- **UI** (`apps/arkiv-agent/lib/change-summary.ts`, `components/live/sync-indicator.tsx`):
  - No UI lists feed rows today; `lastChanges` had no consumer, and views refetch on `version`. So the readable surface is the sync indicator.
  - Its tooltip now ends with the last update, e.g. "Last update: 1 created · 61 decoded late (last written over an hour ago) · caught up blocks 1,590,000 to 1,594,120 (3,210 changes, not listed one by one)".
  - A catch-up is also announced to screen readers.
  - Freshness, the poll interval and the decode grace period are unchanged. Checked in the browser on a copied index with inserted rows.

**Tests:**
- unit 901 (db and indexer on migrated temp DBs):
  - one caught-up row extended across spans and counting expiries;
  - the existing floor test now expects its summary row;
  - late decode at the decode block; a fresh decode stays `decoded`;
  - a 60-record late batch gives one batch row;
  - `readFeed` parses summary rows;
  - `describeChanges` (3).
- typecheck and build green.
- e2e 69 passed, 2 failed: the known baseline failures `price-chart.e2e.ts:30` and `decode.e2e.ts:52`.

**Feed read timings** (T10's `scripts/bench/feed-poll.ts`, Rabdi copy; raw data `docs/perf/feed-poll-t15-2026-12-06.json`). Same as or below T10's numbers:
- one client p50: 3.6 / 3.9 / 13.4 / 37.0 ms at 0 / 1k / 10k / 50k pending, against T10's 4.2 / 4.7 / 16.1 / 45.0;
- 20 paced clients with the writer, 10k pending: p50/p95 18.0 / 38.2 ms, against 24.1 / 38.8;
- writer p95 ≤ 1 ms.
The differences are machine noise; there is no regression.

**Restart needed: yes, both indexers, for the new rows to be written** (owner's OK needed to restart them).
- The indexer writes the feed, so until it restarts nothing changes: no new kinds, same behaviour as today.
- The app can be deployed before or after. Old rows parse as before, and the UI only adds tooltip text when new kinds appear.
- No migration, so order doesn't matter.

**Deviations, flagged**
1. "Late decode labelled as such": no UI lists individual feed rows, so the label is in the API kind and the sync indicator's tooltip, not in a list.
2. Batching late decodes past 50 a batch was not in the task. It is there to keep a first build or a long backlog from flooding the feed.
3. No Arkiv friction found (the gaps were in our indexer), so no `arkiv-feedback.md` entry.

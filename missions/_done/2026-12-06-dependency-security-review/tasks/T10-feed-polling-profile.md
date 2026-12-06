# T10 — Change-feed polling profile (A42)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T01 (Coder's queue; no code dependency)
- **Workspace:** branch perf/feed-polling, worktree ~/dev/worktrees/arkiv-agent-feed-polling (from main when claimed; never push)

## Inputs
- 196aa15 added a partial SQLite index for the live decode backlog; the median feed read fell from 104 ms to 4.7 ms on a Rabdi snapshot.
- Handoff note: profile concurrent polls and a growing decode queue before deciding whether the indexer should publish precomputed counts. Keep freshness, load-generator sampling and the decode grace period.

## Milestones
- [x] Profile feed reads with concurrent polls (1, 5, 20 clients) and a growing decode queue (0, 1k, 10k pending) on a copied DB: p50 and p95 read time, CPU, and effect on the indexer's write loop
- [x] If any case is slow, a design for indexer-published counts (or another fix) that keeps freshness, sampling and the grace period; else write down that it's not needed, with the numbers
- [x] Recommendation for the owner, with numbers. Build only after the owner chooses

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06T12:24Z claimed (coder_claude-code_opus-5.5-med). Harness `scripts/bench/feed-poll.ts` (runs `readFeed` on a copied Rabdi index; a child process runs the decoder write transaction at 50/s). Raw results: `docs/perf/feed-poll-2026-12-06.jsonl`.
- 2026-12-06T12:40Z first run done (Rabdi copy, 185k live, today's backlog ~11.9k). One client, median read: 4.2 ms (queue 0), 4.7 (1k), 16 (10k), 45 (50k), so it scales with the backlog count. Paced 20 clients (every 5 s) plus writer: p50/p95 13/18, 13/20, 24/39, 47/75 ms; CPU 4 to 16 %. The writer is unaffected (p95 1.9 to 3.8 ms, against 2.1 alone). Outliers of 2 to 7.6 s, seemingly when the 60 s busy-owner cache (a 7-day groupBy) refreshes under load; not yet confirmed. Next: confirm the busy-owner refresh cost, write the recommendation doc, hand off. Parked for respawn.
- 2026-12-06T12:50Z busy-owner lookup measured: ~160 ms warm, 165 ms under 19 clients, 1.9 s cold disk; it does not explain the outliers. Recommendation written in docs/perf/feed-polling.md.
- 2026-12-06T12:33Z review 3/3: candidate 727acf8, board d0fa28f.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board d0fa28f). Result: queued, watcher live, message 3249A74C; pickup via the board.

## Handoff

**What changed** (branch perf/feed-polling): measurement only, no product code or config.
- `docs/perf/feed-polling.md`: method, tables, conclusion and recommendation.
- `docs/perf/feed-poll-2026-12-06.jsonl`: raw results.
- `scripts/bench/feed-poll.ts`, `scripts/bench/busy-owners.ts`: the harnesses. They run only on a copied index; the first refuses `data/` paths unless told otherwise and restores what it changes.

**Finding:** precomputed counts aren't needed now.
- With 20 viewers polling every 5 s and today's ~10k backlog: p50 24 ms, p95 39 ms, under 10 % of a core.
- The decoder's write latency is unchanged in every case (p95 1.9 ms against 2.1 alone).
- Per-poll cost is linear in the backlog: 4.2, 4.7, 16 and 45 ms at 0, 1k, 10k and 50k.

**Recommendation for the owner** (build nothing until the owner chooses):
1. If a trigger is hit, memoise the feed's counts per network for 2 to 5 s (app only). This removes the per-viewer multiplier.
2. Indexer-published counts in SyncState only if the backlog stays above ~50k.
3. Move the busy-owner lookup into the indexer.

Triggers are in the doc.

**Open item:** rare 0.2 to 7.6 s outliers in back-to-back runs. They are not caused by the busy-owner lookup; one sits close to the 5 s `busy_timeout`. Unconfirmed. Check production logs before acting.

**Gate:** no product code changed, so no app gate was run. No dependency added (tsx is already a devDependency of the indexer). The live indexes and :3140 were not touched; experiments ran on `sqlite3 .backup` copies.

**Deviations, flagged**
1. Measured `readFeed` directly, not over HTTP, so route and gzip time is excluded.
2. Writes emulate the decoder transaction only, not block ingestion.
3. One machine; numbers are relative guides, not production SLOs.

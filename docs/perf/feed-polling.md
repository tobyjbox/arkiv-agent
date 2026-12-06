# Change-feed polling profile (T10, A42)

**Question:** after 196aa15, which added the partial index on the live decode backlog, is the change feed (`GET /api/changes`, polled every 5 s per open page) still cheap with many viewers and a growing decode queue? Or should the indexer publish precomputed counts?

**Answer: not needed at today's scale.** At a realistic load (20 open pages) the feed stays under 40 ms p95 up to a 10k backlog, about today's level. The indexer's writes are unaffected. Cost grows linearly with the backlog, so precomputed counts become worth building only if the backlog regularly passes about 50k, or if many more viewers poll at once. Recommendation below.

## Method

- **Data.** A `sqlite3 .backup` copy of the Rabdi index on 2026-12-06: 484,737 entities, 185,363 live, a real backlog of 11,929 undecoded live records, and one load generator (17,954 live).
  - To set each queue size, the harness first marks every live record decoded, then un-decodes N live records that are past the grace period and not the load generator's.
  - It restores the original values at the end; this was checked.
- **Reads.** `readFeed()` (`packages/db/src/feed.ts`) is called directly, through one shared Prisma client, the way the app serves all clients from one Next.js process. Each client keeps its own cursor.
  - The HTTP layer (route, gzip) isn't included.
  - The copy is static, so polls return no new changes. That is the common case for a 5 s poll.
- **Writes.** A child process runs the decoder's write transaction (`createDecodeStore().write`: delete attributes, insert attributes, update entity, announce change) at 50 per second. It rewrites already-decoded records with their own attributes, so the work is real but the data doesn't change.
  - Block ingestion isn't emulated.
- **Load shapes:**
  - closed loop (each client polls again immediately): 1, 5 and 20 clients, 10 s;
  - paced (each client polls every 5 s, randomly staggered): 20 clients, 30 s, with the writer;
  - closed loop: 20 clients, 20 s, with the writer.
- **Machine:** an Apple Silicon Mac, Node 22. Raw results are in `docs/perf/feed-poll-2026-12-06.jsonl`. The harnesses are `scripts/bench/feed-poll.ts` and `scripts/bench/busy-owners.ts`.

## Results

### One poll's cost, by backlog (1 client, back to back)

| Pending decodes | p50 | p95 | Polls/s one core can serve |
|---|---|---|---|
| 0 | 4.2 ms | 4.6 ms | 237 |
| 1,000 | 4.7 ms | 5.2 ms | 212 |
| 10,000 (≈ today) | 16.1 ms | 18.3 ms | 60 |
| 50,000 | 45.0 ms | 48.6 ms | 22 |

The `undecodedLive` count dominates once the backlog grows. It walks every pending row through the partial index and filters out the load generator's rows, so its cost is linear in the backlog.

### Realistic load: 20 open pages polling every 5 s (3.5 polls/s), with the decoder writing 50/s

| Pending | Read p50 | Read p95 | Read max | App CPU | Write p50 | Write p95 | Write max |
|---|---|---|---|---|---|---|---|
| — (writer alone) | | | | | 0.85 ms | 2.13 ms | 15.8 ms |
| 0 | 13.0 ms | 17.9 ms | 25 ms | 4.3 % | 0.78 ms | 1.89 ms | 10.9 ms |
| 1,000 | 13.0 ms | 20.2 ms | 2,055 ms | 5.1 % | 0.75 ms | 1.88 ms | 12.0 ms |
| 10,000 | 24.1 ms | 38.8 ms | 230 ms | 8.7 % | 0.66 ms | 1.96 ms | 15.6 ms |
| 50,000 | 46.6 ms | 75.2 ms | 3,427 ms | 16.4 % | 0.56 ms | 3.79 ms | 27.8 ms |

Paced reads are slower than back-to-back reads at small backlogs (13 ms against 4 ms) because each poll starts with cold CPU and SQLite page caches. That cost is fixed and small.

### Stress: clients polling back to back (an upper bound, not a real pattern)

| Pending | Clients | Polls/s | p50 | p95 | Max | With writer: write p95 |
|---|---|---|---|---|---|---|
| 0 | 20 | 232 | 4.3 ms | 4.7 ms | 88 ms | 1.15 ms |
| 1,000 | 20 | 206 | 4.8 ms | 5.2 ms | 93 ms | 0.38 ms |
| 10,000 | 20 | 42 | 16.5 ms | 342 ms | 2,945 ms | 0.91 ms |
| 50,000 | 20 | 15 | 47.4 ms | 927 ms | 1,172 ms | 1.45 ms |
| 50,000 | 20 + writer | 11 | 48.4 ms | 7,650 ms | 7,650 ms | 1.45 ms |

### The load-generator lookup

`readFeed` caches the load-generator owners for 60 s per Prisma client. The refresh is a `groupBy` over 7 days of creates.

| Case | Time |
|---|---|
| first ever (cold disk) | 1,878 ms |
| page cache warm | 156 to 169 ms |
| warm, while 19 other clients poll back to back | 165 ms |

So each process pays about 160 ms once a minute, on the request that happens to refresh. It doesn't explain the multi-second outliers.

## What the numbers say

1. **Freshness is safe at today's scale.**
   - With 20 open pages and about 10k pending, a poll costs 24 ms median and 39 ms p95, using under 10 % of one core.
   - The 5 s poll interval is 100 times longer than the poll.
2. **The indexer is not slowed.**
   - Decoder write latency stays at its no-reader level in every case: p95 1.9 ms against 2.1 ms alone. The worst p95 is 3.8 ms, at 50k pending.
   - WAL keeps readers off the writer's path.
3. **Cost scales with the backlog, not with viewers.**
   - Each poll recounts the backlog. N viewers do N identical counts every 5 s, which is wasted work.
   - At 50k pending this reaches 47 ms per poll and 16 % of a core for 20 viewers. Polls are served one at a time, so about 100 viewers at 50k would saturate the app process.
4. **Rare multi-second outliers (0.2 to 7.6 s)** showed up in several runs at 1k pending and above, mostly back-to-back ones, in a handful of polls each.
   - The load-generator refresh doesn't explain them (165 ms under load).
   - The 5.4 s case is close to the 5 s SQLite `busy_timeout`, which suggests an occasional lock wait.
   - **Not confirmed:** a real 5 s poll would only show this as one late refresh. This is worth checking in production logs before acting on it.

## Recommendation for the owner

Build nothing now. If either trigger below is hit, the cheapest fix that keeps freshness, load-generator sampling and the grace period is, in order:

1. **Share one count across polls (app only, about 20 lines).**
   - Memoise `liveCount` and `undecodedLive` per network for 2 to 5 s, keyed by `indexedBlock`, so 20 viewers cost one count, not 20.
   - Freshness stays within one poll interval, and sampling and the grace period are unchanged, because it's the same query.
   - This removes the viewer multiplier entirely.
2. **Indexer-published counts**, only if the backlog regularly passes about 50k. The decoder already knows its queue (`countPending`).
   - Have it write `{ live, undecodedLive, atBlock }` into `SyncState` each cycle, applying the same 1-in-16 sampling and the 15-block grace period, and have the feed read that row.
   - This makes a poll constant-time (about 4 ms), at the cost of up to one decoder cycle of staleness, and a schema change.
3. **Load generators:** compute the busy-owner list in the indexer as well (it already does, in `enrich.ts`), and store it, removing the 160 ms refresh from the request path.

**Triggers to revisit:**
- the backlog stays above 50k;
- more than about 50 concurrent viewers per process;
- feed p95 above 100 ms in production logs;
- a confirmed multi-second poll in production.

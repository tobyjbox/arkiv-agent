# T10 — Change-feed polling profile (A42)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T01 (Coder's queue; no code dependency)
- **Workspace:** branch perf/feed-polling, worktree ~/dev/worktrees/arkiv-agent-feed-polling (from main when claimed; never push)

## Inputs
- 196aa15 added a partial SQLite index for the live decode backlog; the median feed read fell from 104 ms to 4.7 ms on a Rabdi snapshot.
- Handoff note: profile concurrent polls and a growing decode queue before deciding whether the indexer should publish precomputed counts. Keep freshness, load-generator sampling and the decode grace period.

## Milestones
- [ ] Profile feed reads with concurrent polls (1, 5, 20 clients) and a growing decode queue (0, 1k, 10k pending) on a copied DB: p50 and p95 read time, CPU, and effect on the indexer's write loop
- [ ] If any case is slow, a design for indexer-published counts (or another fix) that keeps freshness, sampling and the grace period; else write down that it's not needed, with the numbers
- [ ] Recommendation for the owner, with numbers. Build only after the owner chooses

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log

## Handoff

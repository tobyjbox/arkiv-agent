# T08 — Catalogue incremental refresh (A42)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T07 (Coder2's queue; no code dependency)
- **Workspace:** branch perf/catalogue-incremental, worktree ~/dev/worktrees/arkiv-agent-catalogue-incremental (from main when claimed; never push)

## Inputs
- d33bdde moved the catalogue rebuild into a worker per network; a stale snapshot still triggers a full rebuild (about 10.6 s on Rabdi before d33bdde).
- Handoff note: profile each stage, then use entity changes to update only the affected datasets once event coverage is proven. Compare against a full build across transfers, expirations, schema changes, rolling windows and cursor gaps.

## Milestones
- [ ] Profile: time per stage of a full Rabdi and Tiramisu rebuild on a copied DB; say where the time goes
- [ ] Event coverage: show which entity events (create, update, extend, transfer, delete, expire) the change feed carries and which it misses; say whether an incremental update can be exact
- [ ] Prototype behind a flag: update only the affected datasets from entity changes since the snapshot's cursor, falling back to a full build on a gap or unknown event
- [ ] Equivalence harness: incremental vs full build give identical output across transfers, expirations, schema changes, rolling windows and cursor gaps; timings before and after
- [ ] Recommendation for the owner (ship, change or drop), with numbers. The flag stays off by default until the owner decides

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log

## Handoff

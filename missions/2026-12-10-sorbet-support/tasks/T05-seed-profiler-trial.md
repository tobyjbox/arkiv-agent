# T05 — Seed profiler trial: one partition end to end, parallel page rate

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T01
- **Workspace:** branch feat/seed-profiler, worktree ~/dev/worktrees/arkiv-agent-seed-profiler-trial (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] Profiler for one partition (`kind = str('compilation')`): counts, top-20 value distributions, key-ref edges; facet rows (E) for that partition
- [x] Page rate with 1, 4 and 8 parallel readers; profile and facet sizes
- [x] Estimate full run time and size; report in the handoff (no owner gate, per A53)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:17:18Z All three milestones done. Candidate 17d90d5 on feat/seed-profiler (pushed). Gate green (unit 940, typecheck, build). Scratch DB deleted.
- 2026-12-10T18:17:18Z NOTIFY intent: T05 review candidate=17d90d5ab3f0218df26393dcc2cecc51070bb2a9 -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh --kind review; attempt 1.

## Handoff


**Candidate:** `17d90d5ab3f0218df26393dcc2cecc51070bb2a9` on `feat/seed-profiler` (pushed; worktree ~/dev/worktrees/arkiv-agent-seed-profiler-trial).

**What changed:** `packages/indexer/src/seed/` (new, unused by Rabdi/Tiramisu paths): `profile.ts` one-pass profiler (per-schema record counts; exact value counts up to 1,000 distinct, then a seeded 2,000-value reservoir tagged `exact: false, sample`; exact key-reference counts with up to 2,000 distinct targets kept; key-shaped hash candidates; payload total exact, median exact or sampled), `read.ts` partition reader (`queryPage` at a pinned block, canonical attribute text), `facets.ts` dictionary-coded `WITHOUT ROWID` facet table (trial shape; T06 makes it a migration). `test/seed.test.ts` (5 tests). `scripts/bench/seed-profiler-trial.ts` and raw data `docs/perf/seed-profiler-trial-2026-12-10.jsonl`.

**Results (Sorbet public endpoint, pinned block):**

| Readers | Pages | Seconds | Pages/s | Median ms per page |
|---|---|---|---|---|
| 1 | 20 | 13.3 | 1.50 | 658 |
| 4 | 80 | 14.3 | 5.61 | 607–683 |
| 8 (5 busy: chain 10, 137, 8453 partitions were empty) | 103 | 13.4 | 7.66 | 497–683 |

- Throughput scales about linearly (~1.5 pages/s per reader, no slowdown per page at 5 busy readers; no rate limit seen).
- Compilation partition, 300 pages capped (not complete: >60,000 records), with payloads: 1.2 pages/s, profile **19 KB** (one schema; 12 of 16 fields exact, `hash`/`name`/`payloadsha256`/`stagingid` sampled), facet rows **75 bytes per record**. 50 sampled values each of `hash`, `payloadsha256`, `stagingid` resolve to no record: hashes, not references (Decode drops them).

**Full-run estimate (15.7M records, 78,561 pages):** one reader ~14.5 h; 5 busy readers (measured rate) ~2.9 h; 8 balanced readers ~1.8 h. Size: profiles well under 1 MB in all; facet rows 75–88 B per record, ~1.2–1.4 GB if every record gets one, ~0.6 GB or less if only `verified_contract` does. Inside the 5 GB target either way.

**For T06 (deviations and design notes):**
- Partitions must be equality-only (range predicates 504, F24). Kinds give 5; `verified_contract` (likely the largest) needs splitting by observed values, not guessed ones: chain ids 10/137/8453 returned nothing. Use values from a first profile pass (e.g. `compilerversion`, 160 distinct in compilation) plus a catch-all `NOT (… OR …)` partition so nothing is missed.
- Select no payload in the full run: payloads cost 20% speed and ~5 KB per record transfer; `size` already exists on sourcefile/code/blob, and payload medians for the other kinds can come from `getEntity` on the reservoir sample (tagged sampled).
- No new Arkiv friction found beyond F22–F24; no feedback entry added.
- Board/task-file commits on main are local, not pushed (grant pushes the task branch only).
\n
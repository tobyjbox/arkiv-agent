# T08 — Spike: support Sorbet's seeded data without ~31 GB on the owner's machine

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch spike/sorbet-size, worktree ~/dev/worktrees/arkiv-agent-sorbet-size (created by the orchestrator from main); push this branch only

## Inputs
- Owner's words (A50): "I need a way for this to NOT take 31 GB on my local copy. Do another spike to investigate options."
- `docs/sorbet-spike.md` (your first spike: genesis sizing, options 1–3), PLAN.md of this mission.
- How the catalogue, history, financials and Ask use the local index: `packages/catalogue`, `packages/db` (Prisma schema), `packages/indexer`, `packages/ask`.

## Milestones
- [x] What the 31.5 GB is made of (per table/column/index), measured on a small real sample rather than extrapolated
- [x] Options, each with local size, import time, and what still works (catalogue, history, financials, Ask): e.g. aggregates/sketches instead of rows, sampling, attribute subset, compact encoding, live reads from the node, a separate/remote store, on-demand partitions; add others you find
- [x] Measure the two or three most promising on a real sample (scratch DATABASE_URL)
- [x] Write-up `docs/sorbet-size-spike.md`: a recommendation with a size target well under 31 GB, trade-offs for the owner, and the changed task list for this mission

## Acceptance criteria
- [ ] No production code changes (docs, `scripts/spike/`, feedback log only); gate green
- [ ] No new dependencies (never axe-core); propose any you'd need instead of adding them
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DB only, deleted after
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:03:40Z All four milestones done: 10,000 real seeded rows plus 1,000 of each other kind loaded into scratch SQLite (our migrations) in 5 layouts, sized with dbstat; scratch DBs deleted. Candidate c96da1d on spike/sorbet-size (pushed). Gate green (unit 926, typecheck, build). Owner added mid-task: Sorbet is a bespoke partner chain, so the approach is tailored (Sourcify profile).
- 2026-12-10T18:04:32Z Board note A53 (owner outcome: browsable locally, Decode kept, <=5 GB target) arrived during the handoff; recommendation updated to D + E (<=1.5 GB), T05/T06 rows adjusted. New candidate b0d4ed9 (supersedes c96da1d before any notification was sent).
- 2026-12-10T18:04:32Z NOTIFY intent: T08 review candidate=b0d4ed9c9177f2d5e4218dede63c68d6fb6bc216 -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh --kind review (dispatch route); attempt 1.

- 2026-12-10T18:05:30Z F08-01 addressed: new section "Decode universe view (F08-01)" (what decode/graph-3d read per dataset and per record; nodes from the profile, edges tallied by the profiler with distinct-target resolution and implicit-ref sampling, record cloud from E or one live page; size: a few KB). New task T11 (Decode from the profile, coder, standard, after T06). Candidate 264ad3b on spike/sorbet-size (pushed); docs only, gate unchanged since c96da1d (green).
- 2026-12-10T18:05:30Z NOTIFY intent: T08 review candidate=264ad3bd1d36fff6491a35bbd5465bb7822b05b4 -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh --kind review; attempt 1.

## Handoff

**Candidate:** `264ad3bd1d36fff6491a35bbd5465bb7822b05b4` on `spike/sorbet-size` (pushed; worktree ~/dev/worktrees/arkiv-agent-sorbet-size).

**What changed (no production code):** `docs/sorbet-size-spike.md`; `scripts/spike/sorbet-sample.py`, `scripts/spike/sorbet-size.ts` (throwaway); `arkiv/arkiv-feedback.md` F24.

**Findings:** the 31 GB was node JSON, not our DB. In today's layout the seeded set would be 51–117 GB (verified_contract: ~7.4 KB per record, 71% in the `Attribute` table and its primary key index). Measured alternatives: entity rows only 13–20 GB; compact dictionary-coded facet table for verified contracts 88 B per record (≤1.4 GB worst case); per-dataset Sourcify profile ~25 KB for 9,543 rows (KB–MB overall).

**Recommendation (tailored, per owner; updated for A53):** D + E (≤1.5 GB, inside the 5 GB target): D, a Sourcify profile (per-dataset counts and top-20 value distributions) built once by a resumable profiler partitioned by `kind` (and `chainid`), shipped as a small file; E, the compact verified-contract facet table, so Sorbet is browsable locally; the Decode aggregate built from the profile (builder needs a profile input, not prototyped); record and dataset pages read the node live; payloads never stored. Target <10 MB (D) / <1.5 GB (E).

**Changed task list:** T05 and T06 replaced (seed profiler trial with parallel-rate measurement and owner gate; then profiler + catalogue profile source + live pages). T01–T04, T07 unchanged. Table in the doc.

**How to verify:** read the doc; rerun the sample and size scripts per its Reproduce section (light load; delete the scratch dir after).

**Deviations / notes**
- The kind mix of the 15.7M is unknown (no `count`; range predicates 504, F24), so sizes are given per kind and as a range, not one number.
- Parallel read speed is not measured; the replaced T05 measures it.
- Board/task-file commits on main are local, not pushed (grant pushes the task branch only).


## Findings (orchestrator, 2026-12-10T18:04:28Z)
- **F08-01** The doc never covers the Decode universe view, which the owner named as a must (A52) and the board note asked for ("say exactly what it needs per entity and how the summary feeds it"). Add a section: what `packages/decode` and `components/decode/graph-3d.tsx` read per entity/dataset today; whether recommendation D (profile) or E (facets) can drive it for the 15.7M seeded records (e.g. a sampled or aggregated universe, plus the load-generator events at full detail); the size it adds; and adjust the task list if Decode needs its own task. Keep it short; then back to review.
- F08-01: Decode section and task T11 added (see doc); edges come from distinct-target resolution of explicit `key` refs; implicit hash refs are sampled, not resolved in full.

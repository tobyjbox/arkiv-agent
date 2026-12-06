# PLAN — 2026-12-06-map-labels

## Research (orchestrator, 2026-12-06T21:51:37Z)
- `apps/arkiv-agent/components/decode/graph-3d.tsx`: a hub carries its name in the scene only if `node.live >= LABEL_MIN_LIVE` (700) or it is selected (`lookOf`, l.149). The cut-off ignores what is shown, so a colour-key filter to small projects (Finance: 16 projects, e.g. Trenches 348 live) shows no names.
- The cut-off exists to stop overlapping names on the full map and for frame rate (an earlier 4x CPU test with inferred hub labels: ~17–18 fps). T13 brought 4x CPU idle to 59.8 fps.

## Scope
Name the N largest shown hubs (N about 30), recomputed when the shown set changes (colour key, colour mode, intro steps); the selected hub keeps its name. Full map looks much as today.

## Non-goals
Dataset (moon) labels; label collision layout; hover tooltips.

## Tasks
- T01 (Coder, fast): rank-based hub labels among shown hubs; tests; frame-rate check.

## Done criteria
- Finance-only view names every shown planet; full map names about the same set as today (within N).
- 4x CPU idle fps on the full Rabdi map within noise of main; unit, typecheck, build, e2e at baseline; merged and pushed with hygiene.

Approval: owner in chat, 2026-12-06T21:51:37Z ("Yes, add a task").

## Amendments
- 2026-12-06T21:54:32Z: A48 owner: Catalogue "Hide load generators" can't be turned back on once removed; make it a toggle. T02 (Coder2, fast). Item: inbox/A48-load-generator-toggle.md.

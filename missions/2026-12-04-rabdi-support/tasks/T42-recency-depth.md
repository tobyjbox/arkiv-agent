# T42 — Universe map depth by write recency (A39)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T40 (same map code; T38 before it)
- **Workspace:** branch feat/recency-depth, worktree ~/dev/worktrees/arkiv-agent-recency-depth (from main once T40 is merged; never push)

## Inputs
- Owner (A39): recently written projects sit nearer the default camera view, older ones further away (depth)
- Today: force-only layout (components/decode/graph-3d.tsx:187-189), default camera looks at the centre from +z (l.214-219); `GraphNode` (packages/decode/src/types.ts:63) has no write time; decode aggregate built in packages/decode/src/assemble.ts
- T31 measurement recipe and frame-rate table (`tasks/T31-universe-speedups.md`, Handoff section)

## Milestones
- [ ] Data: `lastWriteAt` (or block) per project node (and dataset node if cheap) in the decode aggregate; older stored aggregates without it lay out as today
- [ ] Layout: a depth force along the default camera axis (e.g. d3 forceZ with per-node target from recency rank or log-age; strength tuned so member links still hold datasets on their project); recent → toward the camera, old → back. Say how age maps to depth (scale, clamp) and why
- [ ] Legend or guide note: one line explaining "nearer = written more recently" (map-guide or the stats chip); no new colours
- [ ] Re-run T31 measurements on Rabdi (settle time, idle, drag, select; normal and 4× CPU): no regression beyond noise; settle may not get longer than T31 by more than ~1 s
- [ ] Gate green; handoff with screenshots described (default view on both networks)

## Acceptance criteria
- [ ] Linked projects of different ages stay visibly linked (report the mean ref-link length before/after)
- [ ] Rotating the view still works; selection, search fly-to and labels unchanged
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md; d3-force-3d is already present via 3d-force-graph: use it through the existing API only)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

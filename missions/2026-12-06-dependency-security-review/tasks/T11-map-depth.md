# T11 — Decode universe: real depth, not a flat plane (A43)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T07 (same map code)
- **Workspace:** branch feat/map-depth, worktree ~/dev/worktrees/arkiv-agent-map-depth (from main when claimed; never push)

## Inputs
- Owner (A43): "the depth of the universe is too shallow - it looks like all the planets are in a plane - can we stretch the plane in terms of depth more please."
- components/decode/recency-depth.ts: DEPTH 120 (targets from +120 to -120), MAX_AGE 7 days (everything older gets the same -120), ATTRACTION 0.065. graph-3d.tsx wires it; link distances: member 26, ref 110.
- Keep: recent nearer the camera (Rabdi T42, A39), datasets held on their project, labels and click targets, camera fly-to.

## Milestones
- [ ] Measure the current spread on Rabdi and Tiramisu: x, y and z extent (or standard deviation) of project hubs after settling; report z/xy ratio
- [ ] Depth comparable to the width (target z extent at least 60% of the x/y extent, tune by eye too). For example: scale DEPTH to the layout's radius, spread old projects by age rank or a longer log tail instead of clamping at 7 days, and/or a light z-spread for projects with the same age. Recent still nearer the camera
- [ ] Default view and auto-rotate still frame the whole map (camera distance or fit adjusted if needed); fog or label scaling still reads well
- [ ] Re-run the T31 frame-rate checks on Rabdi (idle, drag, select, 4x CPU): no regression beyond noise
- [ ] Unit tests for the new depth mapping; browser check both themes; screenshots described in Handoff (front and side view)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

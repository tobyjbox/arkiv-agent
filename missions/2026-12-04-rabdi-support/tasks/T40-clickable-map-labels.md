# T40 — Click a project's name on the Decode map (A36)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T38 (same map code)
- **Workspace:** branch feat/clickable-map-labels, worktree ~/dev/worktrees/arkiv-agent-clickable-map-labels (from main once T38 is merged; never push)

## Inputs
- Owner (A36): clicking a project's name label on the universe map does the same as clicking its planet
- Code: components/decode/graph-scene.ts (label sprites/CanvasTexture in `userData.parts` since T31), graph-3d.tsx (node click/hover handlers via 3d-force-graph); T31 handoff (`tasks/T31-universe-speedups.md`, Handoff section) for the restyle-in-place design and the frame-rate table

## Milestones
- [x] A label click selects its project exactly as a planet click does (same selection, camera flight, pane); hover over a label shows the pointer cursor and the node tooltip
- [x] Hit area matches the visible label text (not a huge invisible box); labels behind other nodes don't steal clicks meant for nearer planets
- [x] Re-run the T31 Rabdi measurements (idle, drag, select; normal and 4× CPU): no regression beyond noise
- [x] Gate green; handoff

## Acceptance criteria
- [ ] Works for labelled and inferred (≈) names, on both networks, light and dark, Pane at bottom and at side
- [ ] e2e: clicking a visible label opens that project's pane
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

- 2026-12-05T20:37:06Z Codex Coder2 continued on local branch `codex/t40-clickable-map-labels` with owner-approved subagent execution. Candidate `d23e872` is ready for review.

## Handoff

Candidate SHA: `d23e872`.

- Labels keep their existing paint and positioning. Native Three.js picking is limited to the text bounds and keeps nearer planets first. Glows and rings still ignore pointer events. Label hover and click use the existing project tooltip, cursor, camera and pane behavior.
- Unit tests cover horizontal and vertical padding, overlapping nearer planets, and removal of dimmed label hits. Sandbox-enabled Chrome tests exercise actual label pixels: Tiramisu Dark with the side pane and Rabdi Light with the bottom pane. Both passed.
- Independent integrated gate: 844 unit tests, workspace typecheck and production build, and all 64 production Chrome tests passed on the fee-seeded test fixtures. No dependency changes.
- Paired Rabdi snapshots had identical Decode aggregates (685 projects, 1,593 datasets). At 1×, baseline → candidate idle/hover/drag/select FPS were 59.6→59.6, 59.4→59.4, 59.8→59.8 and 59.1→59.5. At 4× they were 22.9→29.2, 19.5→26.5, 27.5→28.0 and 52.4→49.9. Each condition had one short trial. The selection dip was 4.8%, with zero long tasks in both selection windows. The timer drove selection through the picker; the separate Chrome tests used direct label clicks.

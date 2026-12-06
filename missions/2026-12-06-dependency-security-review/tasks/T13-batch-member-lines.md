# T13 — Decode map: batch the membership lines into one draw (A43 follow-up)

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T11 (merged)
- **Workspace:** branch perf/batch-member-lines, worktree ~/dev/worktrees/arkiv-agent-batch-member-lines (never push)

## Inputs
- Owner accepted T11's depth (Rabdi z/xy 0.65) with its cost: under 4x CPU idle fell from about 47 to 27-33 fps, because more link lines are in view. Each link is its own three.js line, one draw call each: LINE_STRIP draws went from 1,067 to 1,631 per frame on Rabdi (T11 Handoff).
- Most of those lines are membership lines (project to dataset; `kind: "member"`, MEMBER_COLOR, width 0, no curvature, no particles, no hover or click: graph-3d.tsx linkColor/linkWidth/linkCurvature/linkHoverPrecision handlers return early for member).
- Measurement recipe and baselines: T31 and T28 scripts (Rabdi, normal and 4x CPU; idle, drag, zoom, select), T11 table.

## Milestones
- [x] Draw every membership line as one batched `THREE.LineSegments` (one BufferGeometry, positions updated from node positions each tick and while the layout moves; static once settled), and hide the per-link objects for member links (for example `linkVisibility` false for member). Ref, shape and builder links stay as they are (they carry hover, click, particles and curvature)
- [x] Same look as today in both themes: colour, opacity, fog, and lines hidden or dimmed exactly when their project or dataset is hidden, dimmed, filtered by the colour key, or outside the selected project's focus
- [x] Measure on Rabdi against main (alternating runs, normal and 4x CPU; idle, drag, zoom, select, draw calls per frame). Target: draw calls down by at least 1,000 per frame, and 4x CPU idle back to at least main-before-T11 (~47 fps)
- [x] Unit test for the batched geometry update (positions, hidden ends); e2e or browser check that selection focus and the colour key still hide lines; gate green

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log
- 2026-12-06T17:02Z claimed (coder_claude-code_opus-5.5-med); worktree at main cf77558.
- 2026-12-06T17:40Z implementation 41cd112; gate green apart from the two known e2e baseline failures.
- 2026-12-06T17:25:47Z review 3/3: candidate 1ce4862, board b11e5ce.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board b11e5ce).

## Handoff

**What changed** (branch perf/batch-member-lines, commit 41cd112)
- `components/decode/graph-scene.ts`:
  - `writeSegments(links, isShown, out)` writes six floats per shown link and skips ends the layout hasn't placed yet.
  - `createSegmentBatch(scene, color, opacity)` makes one `THREE.LineSegments` with a dynamic position buffer that grows as needed. Draw range = shown lines; `frustumCulled` off; no raycast.
  - The material copies the force graph's own thin-line material: `LineBasicMaterial`, same colour, opacity 0.42, transparent, no depth write, fog on, `renderOrder` 10.
- `components/decode/graph-3d.tsx`:
  - Member links get `linkVisibility` false, so three-forcegraph builds no object for them. They stay in the force simulation (link distance and strength unchanged).
  - The batch is redrawn in the scene's `onBeforeRender` whenever the node batches are (layout tick, engine stop, restyle) and when the graph's links change (the intro steps).
  - One rule, `isLinkShown(link, selected)`, now decides visibility for both the batch and the per-link objects, so selection focus hides member lines exactly as before. The colour key hides projects by removing their nodes and links, so their lines go too.
  - Ref, shape and builder links are untouched: hover, click, particles, curvature.
  - The map element carries `data-member-lines` (lines drawn), written only when the count changes, for the browser test.
- Tests:
  - `graph-scene.test.ts`, 3 new: positions and unplaced ends; the hide rule; one LineSegments with the line look that follows moves, hides and grows.
  - `e2e/member-lines.e2e.ts`: selecting a project draws fewer lines; Back restores all; colour key Hide all gives 0; Show all gives all again.

**Measurement** (T28 script with a LINE_STRIP counter; Rabdi; production builds of this branch and of main cf77558 on copied indexes; alternating, 2 runs each). Raw data: `docs/perf/member-lines-2026-12-06.jsonl`.

| Run | idle fps | drag | zoom | draws/frame (idle) | LINE_STRIP/frame |
|---|---|---|---|---|---|
| main, normal | 59.8 / 59.8 | 59.7 / 27.9 | 59.9 / 26.4 | 2,377 / 2,386 | 1,388 / 1,396 |
| T13, normal | 59.8 / 59.8 | 59.9 / 59.9 | 59.8 / 59.8 | 990 / 990 | 0 / 0 |
| main, 4x CPU | 43.9 / 34.7 | 41.6 / 44.4 | 40.6 / 56.2 | 2,390 / 2,392 | 1,401 / 1,403 |
| T13, 4x CPU | **59.8 / 59.8** | 59.8 / 59.8 | 59.6 / 59.8 | 989 / 990 | 0 / 0 |

- Draws are down by about 1,400 a frame. Every LINE_STRIP draw was a membership line; the other links are cylinders (meshes) and are unchanged.
- 4x CPU idle is 59.8 fps, above the pre-T11 ~47 target.
- A third 4x run on the final commit (with the data attribute) matched: idle 59.8, drag 59.7, zoom 59.6, 990 draws.
- The "select" window (click at the centre) is unchanged: 17 to 19 fps at 4x on both. Its cost is the node restyle and long tasks, not lines.

**Look:** checked in the browser on both builds, side by side. Same thin blue-grey spokes, fog and opacity. Selecting a project (AXIS) leaves only its lines. In the light theme the map keeps its dark scene, as before.

**Gate:**
- unit 883, typecheck and build green;
- e2e 69 passed, 2 failed: the known baseline failures `price-chart.e2e.ts:30` and `decode.e2e.ts:52`;
- no new dependencies, no Arkiv friction.

**Deviations, flagged**
1. Draw order: the per-link lines were each depth-sorted among the other transparent links. The batch sorts as one object. With no depth write and opacity 0.42, I saw no visible difference.
2. In passing: fixed T12's colour-key e2e flake (the caption locator now takes the visible copy), found during T04's gate run.

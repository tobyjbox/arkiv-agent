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
- [ ] Draw every membership line as one batched `THREE.LineSegments` (one BufferGeometry, positions updated from node positions each tick and while the layout moves; static once settled), and hide the per-link objects for member links (for example `linkVisibility` false for member). Ref, shape and builder links stay as they are (they carry hover, click, particles and curvature)
- [ ] Same look as today in both themes: colour, opacity, fog, and lines hidden or dimmed exactly when their project or dataset is hidden, dimmed, filtered by the colour key, or outside the selected project's focus
- [ ] Measure on Rabdi against main (alternating runs, normal and 4x CPU; idle, drag, zoom, select, draw calls per frame). Target: draw calls down by at least 1,000 per frame, and 4x CPU idle back to at least main-before-T11 (~47 fps)
- [ ] Unit test for the batched geometry update (positions, hidden ends); e2e or browser check that selection focus and the colour key still hide lines; gate green

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

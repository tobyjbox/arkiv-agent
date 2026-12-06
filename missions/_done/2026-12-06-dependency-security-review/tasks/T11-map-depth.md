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
- [x] Measure the current spread on Rabdi and Tiramisu: x, y and z extent (or standard deviation) of project hubs after settling; report z/xy ratio
- [x] Depth comparable to the width (target z extent at least 60% of the x/y extent, tune by eye too). For example: scale DEPTH to the layout's radius, spread old projects by age rank or a longer log tail instead of clamping at 7 days, and/or a light z-spread for projects with the same age. Recent still nearer the camera
- [x] Default view and auto-rotate still frame the whole map (camera distance or fit adjusted if needed); fog or label scaling still reads well
- [ ] Re-run the T31 frame-rate checks on Rabdi (idle, drag, select, 4x CPU): no regression beyond noise
- [x] Unit tests for the new depth mapping; browser check both themes; screenshots described in Handoff (front and side view)

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`

## Progress log
- 2026-12-06 claimed; spread measured, rank-based depth scaled to layout width, unit tests, A/B frame rates, browser check, gate.

## Handoff
**Milestone status:** 4 of 5 met. The frame-rate milestone is not: idle under 4× CPU regresses. Details below.

**Spread before → after**: project hubs, 90th-percentile extent (5th to 95th percentile).
- Measured by rerunning the map's own force layout offline: d3-force-3d with the same link, charge, centre and depth forces, 400 ticks, the default view's nodes.
- Tiramisu (131 hubs): x/y 1,287 × 1,272, z 366, **z/xy 0.29** → x/y 1,216 × 1,163, z 737, **z/xy 0.62**.
- Rabdi (711 hubs): x/y 1,711 × 1,695, z 455, **z/xy 0.27** → x/y 1,569 × 1,563, z 1,020, **z/xy 0.65**.
- Furthest node from the centre: Rabdi 1,226 → 1,157, Tiramisu 848 → 807. The camera framing still fits; the map got slightly more compact in x/y.

**Change** (`components/decode/recency-depth.ts`):
- Depth comes from **recency rank**, not clamped age. `depthByRecency` gives each project a place in [-1, 1], from +1 (most recent, nearest the camera) to -1 (oldest), evenly by rank.
  - Equal ages are ordered by id, so they spread too and stay stable.
  - Nothing piles onto the old "older than 7 days" plane any more.
- The half-range follows the layout: `depthRange` is 0.85 × the root mean square of the nodes' x/y, at least 120, recomputed each tick. Depth keeps pace with width on any map size.
- Datasets still share their project's target, and the spring strength (0.065 × alpha) is unchanged. Recent projects stay nearer, and camera fly-to, labels and clicks are untouched.
- Frame, fog and labels are unchanged: framing already uses the 3D reach, and the fog adds a depth cue to the far half.

**Tests:** `recency-depth.test.ts` (5) covers:
- the rank spread and its order;
- no shared plane for projects older than a week;
- equal ages and unknown last writes;
- the range scaling and its floor;
- the force pulling a project and its datasets together, towards ± the range.

**Browser check (Rabdi):**
- Dark front view: a deep field, with nearer projects larger and brighter and far ones fogged.
- Side view (dragged about 90°): a full volume, not a line.
- Light theme: the same, and the controls read fine.

**Frame rates (T28 script, Rabdi):** A/B against a build of main 48c5c7b, alternating, 2 runs each.

| Run | idle | drag | zoom | select |
|---|---|---|---|---|
| main, normal | 59.9 / 59.8 | 59.8 / 59.9 | 59.9 / 59.8 | 59.4 / 59.6 |
| T11, normal | 59.8 / 59.8 | 59.7 / 59.8 | 59.9 / 59.8 | 59.4 / 59.4 |
| main, 4× CPU | 47.1 / 46.6 | 52.7 / 45.2 | 57.7 / 44.2 | 25.1 / 21.6 |
| T11, 4× CPU | **27.5 / 32.9** | 34.0 / 3.9 | 30.5 / 12.4 | 15.6 / 16.9 |

- At normal speed there is no change. **Under 4× CPU, idle drops about 35%**, beyond noise. (The 3.9 drag run had 60 s of long tasks, an outlier of the kind seen on main before.)
- Cause: draw calls per frame went from 2,310 to 2,950. A WebGL call count showed `LINE_STRIP` draws (the link lines) rising from 1,067 to 1,631 per frame; other draws barely moved (elements 1,221 → 1,300, instanced 3 → 3).
  - So more link lines are on screen at once, not more work per node. Each line is its own draw call, which costs CPU at 4×.
- Follow-up that would fix it, outside this task: draw the membership lines (most of the ~1,700) as one batched line segment set instead of one object per line, which would remove well over 1,000 draw calls a frame on Rabdi. Alternatively, DEPTH_SHARE could be lowered (0.85 now), trading depth for fewer lines in view.

**Gate:**
- vitest 880/880, typecheck green, build green.
- e2e 66/68. `price-chart.e2e.ts:30` and `decode.e2e:52` fail on main 48c5c7b too (checked on a temporary build of main, since removed).
- No new dependencies. No Arkiv friction.

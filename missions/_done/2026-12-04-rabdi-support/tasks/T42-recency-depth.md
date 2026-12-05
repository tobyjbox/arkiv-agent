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
- [x] Data: `lastWriteAt` (or block) per project node (and dataset node if cheap) in the decode aggregate; older stored aggregates without it lay out as today
- [x] Layout: a depth force along the default camera axis (e.g. d3 forceZ with per-node target from recency rank or log-age; strength tuned so member links still hold datasets on their project); recent → toward the camera, old → back. Say how age maps to depth (scale, clamp) and why
- [x] Legend or guide note: one line explaining "nearer = written more recently" (map-guide or the stats chip); no new colours
- [x] Re-run T31 measurements on Rabdi (settle time, idle, drag, select; normal and 4× CPU): no regression beyond noise; settle may not get longer than T31 by more than ~1 s
- [x] Gate green; handoff with screenshots described (default view on both networks)

## Acceptance criteria
- [ ] Linked projects of different ages stay visibly linked (report the mean ref-link length before/after)
- [ ] Rotating the view still works; selection, search fly-to and labels unchanged
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md; d3-force-3d is already present via 3d-force-graph: use it through the existing API only)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

- 2026-12-05T21:02:52Z Owner-approved Codex coder implemented and handed off candidate `cc3ea67` on local branch `codex/t42-map-recency-depth`. Independent paired browser validation uses the same refreshed Decode aggregates for both builds.

## Handoff

Candidate SHA: `cc3ea67`.

- The Decode aggregate carries optional `lastWriteBlock` values from the catalogue. A project takes the maximum across its datasets. This measures the latest indexed record mutation and includes lifecycle writes. Older aggregates without the field retain the existing layout.
- One existing force-graph hook adds a mild 0.065 spring on the world Z axis. Targets span +120 to −120 units on a logarithmic block-age scale, with a 1,800-block pivot and a one-week clamp. Each project and its member datasets share the project’s target. Link strengths, selection and camera controls stay on their existing paths. The map guide describes the default-view convention.
- Chrome geometry preserved all matched edge and hub IDs. Mean rendered reference arc length in world units, baseline → candidate: Rabdi 1× 135.94→153.88, Rabdi 4× 181.30→198.18, Tiramisu 1× 84.29→79.15. Mean member lengths moved by less than 0.6 units. Projects separated in recency by at least an hour remained visibly linked.
- Engine stop changes were +36 ms (Rabdi 1×), +79 ms (Rabdi 4×) and −3 ms (Tiramisu 1×). On both candidate default views the median newest-quartile project sits nearer the +Z camera than the median oldest-quartile project. The Rabdi view retained dense curved links and Tiramisu retained its sparser named clusters.
- Independent integrated unit suite (859 tests), workspace typecheck and production build passed. No dependency changes.
- Initial 4× idle sample was 29.2→21.8 FPS. A reverse-order repeat did not reproduce it (fixed sample 28.8→27.7 FPS). After engine stop and camera settling, reverse idle measured 26.3→28.0 FPS with p95 frame time at 50.0 ms in both builds. Reverse 4× hover/drag/select were 21.5→27.6, 26.1→27.1 and 52.3→50.3 FPS. Normal-speed operation stayed near 60 FPS when idle, dragging and selecting.
- The complete production Chrome suite passed all 64 tests on the recency-bearing fixtures. All four additional Rabdi label and search checks passed.

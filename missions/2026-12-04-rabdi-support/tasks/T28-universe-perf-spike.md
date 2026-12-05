# T28 — Spike: Decode universe view performance on Rabdi (A29)

- **Persona:** qa
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip)
- **Workspace:** read-only review of main (own port, e.g. 3126); local branch review/universe-perf for the task file only; never push

## Inputs
- Owner (A29): the Decode 3D "universe" map is slow and laggy on Rabdi; identify improvements, owner picks
- Code: apps/arkiv-agent/components/decode/graph-3d.tsx, graph-scene.ts, records-cloud.ts, decode-view.tsx, map-search.tsx; the decode aggregate it loads
- Sizes: Rabdi ~796 projects / ~1,885 datasets; Tiramisu ~168 projects

## Milestones
- [ ] Measure on both networks in installed Chrome (repo Playwright config or DevTools tracing; no `playwright install`): page load to first frame, payload size, frame rate idle / while dragging / zooming / on search fly-to, main-thread long tasks, memory, draw calls if visible
- [ ] Find the causes in code (per-frame work, object and material counts, labels, physics or layout ticks, React re-renders, payload parsing)
- [ ] List options for the owner: each with expected gain (measured or estimated), effort (S/M/L), visual or behaviour trade-off, and risk; rank them; flag any quick wins
- [ ] Handoff

## Acceptance criteria
- [ ] Numbers for both networks, before any change; how each was measured, so a build row can re-run them
- [ ] Options are concrete (what changes, in which file); no code changes in this task
- [ ] No new dependencies proposed without saying so plainly (owner OK needed; never axe-core, A15)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

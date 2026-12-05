# T16 — Search on the decode 3D map (find a cluster and zoom to it)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/map-search, worktree ~/dev/worktrees/arkiv-agent-map-search (from main; never push)

## Inputs
- A18 (owner, verbatim): "on the data insights universe view - we need a Search field that I can type "canton" or some string into and that finds the cluster of planets and zooms into it" / "witha dropdown search match UI like we have done before"
- The view: Arkiv-Decode's 3D map (`components/decode/decode-view.tsx`, `graph-3d.tsx`, `graph-scene.ts`). Selecting a project already flies the camera to its hub (`graph-3d.tsx` selection effect, `cameraPosition(..., 1100)`); a dataset click focuses the dataset and shows its records
- "Like we have done before": reuse the dropdown match UI and keyboard model of the ⌘K command palette (`components/shell/command-palette.tsx`) and the network picker (design/08), with matched text highlighted where the palette does
- Design system: design/01, design/02; decode map palette in design/09 (both themes); the map guide (`map-guide.tsx`) lists controls and should mention search

## Milestones
- [ ] Search field on the map (placement that doesn't cover the graph at 375 px): case-insensitive substring match on project names/labels and dataset names (e.g. "canton"), results in a dropdown grouped Projects / Datasets with counts, empty state "No match"
- [ ] Choosing a result (click, Enter, arrows) selects it and zooms the camera to that cluster (project hub, or the dataset); Esc clears and refocuses; announced politely for screen readers
- [ ] Unit tests for matching; an e2e that types a known project name and asserts the selection; map guide updated; gate green

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Works on both networks and both themes; keyboard-only usable; 44 px targets below 400 px
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

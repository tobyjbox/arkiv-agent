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
- [x] Search field on the map (placement that doesn't cover the graph at 375 px): case-insensitive substring match on project names/labels and dataset names (e.g. "canton"), results in a dropdown grouped Projects / Datasets with counts, empty state "No match"
- [x] Choosing a result (click, Enter, arrows) selects it and zooms the camera to that cluster (project hub, or the dataset); Esc clears and refocuses; announced politely for screen readers
- [x] Unit tests for matching; an e2e that types a known project name and asserts the selection; map guide updated; gate green

## Acceptance criteria
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Works on both networks and both themes; keyboard-only usable; 44 px targets below 400 px
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:03:32Z M1 to M3 done (bc7b6ce, 9cc10f2). Search field above the map, matcher in lib/map-search.ts (7 unit tests), e2e/map-search.e2e.ts (3 tests). Vitest 748/748, typecheck, build green; full e2e 49/49 on port 3136. No Arkiv friction found.

## Handoff
**What changed** (branch feat/map-search, from main dbacd0c):
- `lib/map-search.ts` (+ test): `searchMap(nodes, query)`, a case-insensitive substring match. Projects match on their name; datasets on their own name or their project's name, so "canton" finds the project and its datasets. Order: earlier match, then shorter name, then A to Z. At most 6 per group, with full counts. `describeResults` gives the polite announcement.
- `components/decode/map-search.tsx`: a combobox ("Find a project or dataset on the map") with the ⌘K palette's dropdown look and keys. Results are grouped Projects / Datasets with counts ("top 6" when capped), the match underlined in accent and bold, and "No match" when nothing matches. ArrowDown/Up (wrapping), Home/End, Enter chooses, click chooses, and Esc clears and keeps focus. Esc on an empty field still leaves full screen. Live region: counts after typing pauses, and "Zoomed to X." on choice.
- `graph-3d.tsx`: a `MapApi.focus(id)` (via `api` ref) that does what a click does: a project flies to its hub, a dataset flies there and shows its records. It waits up to 6 s for a node that was just put back on the map. Hub fly-to factored into `flyTo`. `onApiReady` handles a choice made before the 3D view loaded.
- `decode-view.tsx`: the field sits in a column above the map, inside the same 620 px or full-screen height, so it never covers the graph at any width. Choosing a node hidden by the colour key turns that key item back on, and one hidden by "Unlabelled wallets" turns wallets on, before flying.
- `map-guide.tsx`: a new "Find a project or dataset on the map" entry under Controls.

**How to verify** (`apps/arkiv-agent`, a local Tiramisu index with decode built): `pnpm test`, `pnpm typecheck`, `pnpm build`, `PORT=3136 pnpm exec playwright test e2e/map-search.e2e.ts`. By hand: /decode?network=tiramisu, type "canton", then Enter or ↓ Enter.

**Results:** vitest 748/748 (7 new); typecheck and build green; full e2e 49/49 (3 new). The map-search e2e also passed 144 times in repeat runs after the fix. One earlier repeat run had 4 fails on the announcer; I could not reproduce it after the announcer locator was scoped to the visible Map region. A hidden streamed copy of the page had been matched once (strict-mode violation).
- Checked in the browser: light at 1280 px (dropdown, project zoom, dataset zoom with its records table, Esc), dark at 375 px (44 px field, no overflow, dropdown over the map). Hidden-node case: "Unclear" switched off, chose canton-venues, the key item came back on and the map zoomed.
- No new dependencies.

**Limits:** the Rabdi index here has no decode built ("works these numbers out after it syncs"), so on Rabdi I only saw the not-built screen, where the map and search are not rendered. The code has nothing network-specific. The palette has no match highlighting to copy, so I added an underline + bold highlight.

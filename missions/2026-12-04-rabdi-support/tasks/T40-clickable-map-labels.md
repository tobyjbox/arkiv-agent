# T40 — Click a project's name on the Decode map (A36)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T38 (same map code)
- **Workspace:** branch feat/clickable-map-labels, worktree ~/dev/worktrees/arkiv-agent-clickable-map-labels (from main once T38 is merged; never push)

## Inputs
- Owner (A36): clicking a project's name label on the universe map does the same as clicking its planet
- Code: components/decode/graph-scene.ts (label sprites/CanvasTexture in `userData.parts` since T31), graph-3d.tsx (node click/hover handlers via 3d-force-graph); T31 handoff (`tasks/T31-universe-speedups.md`, Handoff section) for the restyle-in-place design and the frame-rate table

## Milestones
- [ ] A label click selects its project exactly as a planet click does (same selection, camera flight, pane); hover over a label shows the pointer cursor and the node tooltip
- [ ] Hit area matches the visible label text (not a huge invisible box); labels behind other nodes don't steal clicks meant for nearer planets
- [ ] Re-run the T31 Rabdi measurements (idle, drag, select; normal and 4× CPU): no regression beyond noise
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Works for labelled and inferred (≈) names, on both networks, light and dark, Pane at bottom and at side
- [ ] e2e: clicking a visible label opens that project's pane
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

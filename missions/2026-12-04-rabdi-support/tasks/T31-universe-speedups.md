# T31 — Decode universe view speed-ups 1, 2, 3 (A30, from T28)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T28 (accepted)
- **Workspace:** branch perf/universe-speedups, worktree ~/dev/worktrees/arkiv-agent-universe-speedups (from main; never push)

## Inputs
- T28 spike (`tasks/T28-universe-perf-spike.md`, Handoff section): measurements table, "Causes in code" and "Options" 1-3, and the re-run recipe (measurement script; save it as a temp file, never commit it)
- Owner (A30): build options 1, 2 and 3 only (not 4 to 8)
  - 1: one material per colour/kind cached in a Map; one shared torus geometry scaled per hub (graph-scene.ts)
  - 2: no `nodeThreeObject` rebuild on select or colour; keep core/halo/ring/label refs in `userData` and change colour/visibility in place; dispose replaced textures (graph-3d.tsx ~257/264/279)
  - 3: on large graphs, directional particles only on the selected project's links (or when ref links < 200); bloom at half resolution; replace the per-hub `onBeforeRender` ring tilt with one per-frame update

## Milestones
- [ ] Option 2 (biggest select win), with the existing decode e2e still green
- [ ] Option 1
- [ ] Option 3
- [ ] Re-run T28's measurements on both networks (normal and 4× CPU) and put a before/after table in the handoff; gate green; handoff

## Acceptance criteria
- [ ] Map looks the same apart from calmer particles on large graphs (selection dimming, labels, colours by purpose and by privacy flags, rings unchanged); say any visible difference
- [ ] Rabdi select no longer drops below ~50 fps on this Mac; no growth of textures/geometries across repeated selects (renderer.info before/after 20 selects)
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

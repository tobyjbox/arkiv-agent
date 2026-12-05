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
- [x] Option 2 (biggest select win), with the existing decode e2e still green
- [x] Option 1
- [x] Option 3
- [x] Re-run T28's measurements on both networks (normal and 4× CPU) and put a before/after table in the handoff; gate green; handoff

## Acceptance criteria
- [x] Map looks the same apart from calmer particles on large graphs (selection dimming, labels, colours by purpose and by privacy flags, rings unchanged); say any visible difference
- [x] Rabdi select no longer drops below ~50 fps on this Mac; no growth of textures/geometries across repeated selects (renderer.info before/after 20 selects)
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05 coder2: claimed (93209a9); options 2, 1, 3 in 06bc9c1; measured before and after on both networks (normal and 4× CPU); gate green; browser-checked.

## Handoff
**Branch:** perf/universe-speedups (not pushed). **Implementation:** 06bc9c1.

**What changed** (`components/decode/graph-scene.ts`, `graph-3d.tsx`)
- **Option 2:** `nodeObject` builds a node once and keeps its core, halo, ring and label in `userData.parts`. The new `applyLook` changes colour, visibility and size in place. The three `g.nodeThreeObject(g.nodeThreeObject())` rebuilds (intro colour step, data refresh, select and colour mode) now call `restyle()`, which runs `applyLook` over every placed node. Only a changed name draws a new label, and the old label's texture and material are disposed. Halos and rings are created the first time a node needs them.
- **Option 1:** one material per colour and part (core with its shade, halo with its opacity, ring) in a module-level Map, and one shared `TorusGeometry` scaled by the hub radius.
- **Option 3:**
  - When a map has 200 or more record links, only links touching the selected project carry particles, and none show with nothing selected. Below 200, every record link keeps them as before. The accessor is re-applied on select.
  - Bloom's `setSize` is wrapped so its blur targets are half the size it would pick.
  - The per-hub ring `onBeforeRender` is replaced by one `scene.onBeforeRender` that calls `tiltRings` once a frame for all visible rings.
- New unit test `graph-scene.test.ts` (5 tests): shared materials and geometry, dim and undim in place, 20 restyles with no child growth and the dropped label disposed, quiet nodes, and the ring tilt.

**Before and after.** Same machine, same script as T28 (temp file, deleted), production build, 1440×900 at DPR 2. "Before" is this branch before the change, measured just now. Cells show fps / long-task ms. The 20-select row alternates 10 selects through the map search with 10 "Back to the full map" clicks.

| Phase | Rabdi before → after | Rabdi 4× CPU before → after | Tiramisu before → after | Tiramisu 4× before → after |
|---|---|---|---|---|
| Intro (7 s) | 25.6 / 4,257 → 26.9 / 4,171 | 6.2 / 8,120 → 7.6 / 7,071 | 57.0 / 344 → 57.3 / 326 | 26.6 / 2,463 → 27.7 / 1,946 |
| Settle (10 s) | 32.5 / 6,063 → 33.2 / 6,020 | 6.2 / 8,810 → 7.5 / 8,333 | 59.9 / 0 → 59.9 / 0 | 35.3 / 1,624 → 36.5 / 333 |
| Idle fps (long ms) | 59.8 → 59.8 | **20.5 (1,513) → 26.8 (0)** | 59.8 → 59.8 | 59.8 → 60.0 |
| Drag-orbit | 59.8 → 59.8 | **20.5 / 3,193 → 26.2 / 0** | 59.8 → 59.8 | 59.8 → 59.9 |
| Wheel zoom | 59.6 → 59.9 | **20.6 / 2,211 → 30.6 / 0** | 59.9 → 59.9 | 59.6 → 59.6 |
| Search fly-to | 59.8 → 59.8 | 54.1 → 57.2 | 59.8 → 59.8 | 59.6 → 59.9 |
| Select a project (2.5 s) | **15.6 / 2,452 → 59.4 / 0** | 21.3 / 312 → 21.7 / 214 | 59.5 / 0 → 59.5 / 0 | 21.1 / 1,009 → 21.3 / 1,055 |
| 20 selects | 53.1 / 2,872 → **59.0 / 541** (p95 16.8 ms) | not captured → 40.8 / 2,031 | 59.9 / 0 → 59.9 / 0 | 54.3 / 915 → 55.3 / 891 |
| Draw calls per frame, idle | **5,431 → 4,523** | 5,442 → 4,526 | 1,607 → 1,598 | 1,607 → 1,611 |
| Live GL textures / buffers across 20 selects | 24 / 5,957 → 24 / 5,939 | (after) 24 / 5,316 → 24 / 5,327 | 26 / 1,233 → 26 / 1,255 | 26 / 1,069 → 26 / 1,091 |

**Reading**
- **Rabdi select now holds 60 fps** on this Mac: one select 59.4 fps with no long tasks (was 15.6 fps with 2.5 s of long tasks), and 20 selects 59.0 fps (acceptance: not below about 50).
- **GPU objects:** live textures stay at 24 across 20 selects. Buffers change by about 10 per run, before and after alike, so nothing grows per select. Rabdi holds about 630 fewer buffers overall, because one torus replaces about 800 per-hub tori. The texture leak T28 suspected did not show in live GL texture counts before the change either. Dropped labels are disposed now anyway.
- **4× CPU:** Rabdi idle, drag and zoom rise from about 20 fps to 26–31 fps, and their long tasks drop to zero. Draw calls fall by about 900, because the resting particles are gone.
- **What remains:** a single select under 4× CPU stays about 21 fps on both networks. In that 2.5 s window the cost is now 3d-force-graph re-digesting every link object on `linkVisibility`, plus the camera flight, not the nodes. Options 4 and 5 (instancing, lighter links) are the next step, as T28 said.
- **Rabdi 4×, before:** the 20-select row was not captured. The script's earlier centre click had selected a project, hiding the picker the loop reads names from. The after run starts from the full map.
- **First draw:** Rabdi 4× first draw read 1.0 s before and 2.3 s after. The normal-speed run is the same (0.48 vs 0.47 s), and nothing in this change runs before the first draw, so I read it as throttled-run noise.

**Visible differences**
- Rabdi has 712 record links, over the 200 limit. With nothing selected there is no moving light; selecting a project lights only its links.
- Bloom blurs at half the size, so the glow is fractionally softer. I couldn't tell the difference in screenshots.
- Unchanged: selection dimming, hub labels (700+ records, or the selected hub), colours by purpose and by privacy flags, ring tilt and size. All checked in the browser on Rabdi: full map, selected vyomanaut-demo, then switched to privacy colours with it still selected.

**Checks**
- vitest 791/791, including the 5 new scene tests, typecheck green, build green.
- e2e 56/56. A first full run had one failure in `decode.e2e.ts:52`, a Catalogue progress-bar polling test that doesn't touch the map, while a second server ran alongside. It passed 3 of 3 alone, then the whole suite passed clean.
- No new dependencies. No Arkiv friction (app-side work).

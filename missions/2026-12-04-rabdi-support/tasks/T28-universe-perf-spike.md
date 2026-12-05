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
- [x] Measure on both networks in installed Chrome (repo Playwright config or DevTools tracing; no `playwright install`): page load to first frame, payload size, frame rate idle / while dragging / zooming / on search fly-to, main-thread long tasks, memory, draw calls if visible
- [x] Find the causes in code (per-frame work, object and material counts, labels, physics or layout ticks, React re-renders, payload parsing)
- [x] List options for the owner: each with expected gain (measured or estimated), effort (S/M/L), visual or behaviour trade-off, and risk; rank them; flag any quick wins
- [x] Handoff

## Acceptance criteria
- [x] Numbers for both networks, before any change; how each was measured, so a build row can re-run them
- [x] Options are concrete (what changes, in which file); no code changes in this task
- [x] No new dependencies proposed without saying so plainly (owner OK needed; never axe-core, A15)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T15:42:33Z M1-M4 done (QA_claude-code_opus-5.5-low). main build on :3126, indexes synced 2026-12-05 (Rabdi 796 projects / 1,885 datasets; Tiramisu 168 / 466).
- 2026-12-05T15:42:41Z notify intent: key 2026-12-04-rabdi-support:T28@63ef91767dfe5adefd17d960d4fdd3c988f645a8:review, to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.
- 2026-12-05T15:42:41Z notify result: queued (ak-nudge, live watcher), message E3FAB051; delivery not confirmed.

## Handoff
- **Outcome:** review. No code changes. Local branch review/universe-perf.

### Measurements (before any change)
Installed Chrome via Playwright (`channel: "chrome"`, headless, ANGLE Metal on an Apple M4 Pro), 1440×900 at DPR 2, production build. Draw calls counted by wrapping WebGL draw* calls. Frames from rAF. Long tasks from PerformanceObserver. Script below. "4× CPU" = CDP `Emulation.setCPUThrottlingRate 4`, standing in for an ordinary laptop.

| Phase (window) | Rabdi | Tiramisu | Rabdi, 4× CPU | Tiramisu, 4× CPU |
|---|---|---|---|---|
| HTML payload | 1.82 MB (257 KB gzip) | 0.42 MB | | |
| First WebGL draw after navigation | 0.65 s | 3.1 s (cold server) | 1.4 s | 3.1 s |
| Intro (first 7 s) fps / long-task ms | 23.6 / 4,669 | 56.4 / 349 | 5.3 / 6,382 | 24.3 / 4,396 |
| Settle (next 10 s, layout cooling) fps / long ms | 31.3 / 6,019 | 59.6 / 0 | 5.8 / 9,745 | 32.5 / 5,940 |
| Idle fps (p95 frame) | 59.8 (16.7 ms) | 59.8 | **13.9 (83 ms)** | 57.9 |
| Drag-orbit fps | 59.8 | 59.9 | **18.0** (233 long tasks) | 59.1 |
| Wheel zoom fps | 59.8 | 59.9 | 19.7 | 57.5 |
| Search fly-to fps | 59.5 | 59.5 | 54.1 | 58.8 |
| Select a project (2.5 s) fps / long ms | **13.0 / 2,495** | 59.4 / 0 | 18.9 / 1,777 | 18.3 / 2,294 |
| Draw calls per frame (idle) | **5,437** | 1,607 | 5,447 | 1,606 |
| JS heap after the run | 216 MB | 293 MB* | 190 MB | 77 MB |

*Heap varies with GC timing; it isn't comparable across runs.

**Reading:** on a fast GPU Rabdi idles at 60 fps, but it lags (1) during the ~17 s start-up (layout simulation over 2,681 nodes and 2,942 links) and (2) on every select or colour change (all node objects rebuilt). On an ordinary CPU it lags all the time: 14–20 fps idle and while dragging. Under the same throttle Tiramisu holds ~58 fps, so the cost is CPU-side per-object work in three.js's render loop (5,400 draw calls, each with a matrix update and state change), not GPU fill.

### Causes in code
1. **One object per node** (graph-scene.ts `nodeObject`): each node is a Group with its own Mesh and its own `MeshBasicMaterial`, a halo Sprite with its own `SpriteMaterial`, plus a TorusGeometry and material per hub (built per hub, not shared) and a label CanvasTexture. On Rabdi that is about 2,681 cores + ~2,000 halos + 796 rings, which is most of the 5,437 draw calls. Unique materials stop three.js from batching.
2. **Links:** 1,057 non-member links have `linkWidth > 0` and curvature 0.22, so 3d-force-graph draws each as its own tube mesh. 712 ref links carry 1–5 directional particles, each its own small mesh, updated every frame.
3. **Full rebuild on select or colour** (graph-3d.tsx:257, 264, 279): `g.nodeThreeObject(g.nodeThreeObject())` re-creates every node object, including label canvases. Old materials, geometries and textures are not disposed (likely GPU memory growth over a session; not measured).
4. **Layout:** `warmupTicks(80)` runs synchronously, then `cooldownTime(9000)` keeps d3-force-3d ticking for 9 s over 2,681 nodes. The five-step intro calls `graphData()` four times, re-heating the simulation each time.
5. **Per-frame extras:** UnrealBloomPass at full canvas resolution (DPR 2, so 2880×1800); a ring `onBeforeRender` per hub (796 quaternion copies a frame); autoRotate keeps rendering at idle.
6. **Hover:** `nodeLabel` filters all nodes per hover (graph-3d.tsx:83) and `linkLabel` builds a Map of all hubs per hover (l.109). O(n) per pointer move, minor.
7. **Payload:** the whole graph is inlined in the HTML (1.8 MB). Fine at 0.14 s locally; it parses on the main thread before the first draw.

### Options for the owner (ranked by gain ÷ effort)
| # | Change (file) | Expected gain | Effort | Trade-off / risk |
|---|---|---|---|---|
| 1 | **Quick win: shared materials and geometry.** One material per colour (archetype or flag × hub/dataset/dimmed) cached in a Map, one shared torus geometry scaled per hub (graph-scene.ts) | Fewer state changes; three.js can sort by material. Estimated 20–30% less CPU per frame. Draw calls stay ~5.4k | S | None visible. Low risk |
| 2 | **Quick win: no full rebuild on select or colour.** Keep core/halo/ring/label refs in `userData`; on select or colour, change colours and visibility in place and add or remove one label (graph-3d.tsx 257/264/279) | Select on Rabdi from 13 fps/2.5 s of long tasks to ~60 fps (estimate: Tiramisu, which rebuilds 4× fewer objects, already stays at 59); ends the texture leak | S–M | Must keep dimming and labels identical. Low risk; e2e decode suite covers selection |
| 3 | **Quick win: cap per-frame extras on large graphs.** Particles only on the selected project's links (or when ref links < 200); bloom at half resolution; drop the per-hub `onBeforeRender` (tilt rings once per frame from one camera listener, or make rings Sprites) | Removes up to ~1,500 particle meshes and their per-frame updates; bloom fill ÷4. Estimated +30–50% fps under 4× CPU | S | Less ambient motion on Rabdi at rest. No risk |
| 4 | **Instanced nodes:** cores as one `InstancedMesh` per kind, halos as one additive `Points` or instanced sprite buffer, rings as one InstancedMesh; per-instance colour for dimming; picking through `instanceId` (graph-scene.ts, graph-3d.tsx with `nodeThreeObject` returning an empty Object3D and positions synced on engine tick) | Draw calls 5,437 → ~1,100 (links remain); with #5 under 100. Idle under 4× CPU from 14 fps to ~55 (Tiramisu at 1,600 calls holds 58) | L | Hover and click hit-testing must be re-done. Medium risk; biggest win |
| 5 | **Lighter links:** width 0 (GL lines, batchable) for shape and builder links; curvature only for ref links, or merge all links of a kind into one LineSegments | Up to ~1,000 fewer draw calls | M | Links thinner (1 px lines); arrows/particles unchanged |
| 6 | **Faster start-up:** cut `cooldownTime` to ~3 s and raise `d3AlphaDecay` on graphs over ~1,000 nodes; pass all data once instead of four `graphData()` calls (keep the intro HUD as a visual only); optionally cache positions per node id in sessionStorage so a revisit skips the layout | Settle from ~17 s of jank to ~5 s; revisit near-instant | S (cooldown) / M (cache) | Slightly less settled layout; the intro steps no longer rebuild the graph |
| 7 | Hover: precompute datasets per hub and the hub-name Map once per data change (graph-3d.tsx:83, 109) | Removes O(n) work per pointer move | S | None |
| 8 | Layout in a Web Worker (d3-force-3d off the main thread, positions posted back) | Start-up jank gone | L | **Same deps (d3-force-3d is already a dependency of 3d-force-graph); no new package.** Higher complexity |

**Recommended order:** 2 → 3 → 1 → 6 (cooldown part) as one small build row (all S, no visual change except calmer particles), then decide on 4 (+5) with the owner. No new dependencies are needed for any option.

**Re-run recipe for the build row:** start the production build (`PORT=3126 pnpm start`). Save the script below as `apps/arkiv-agent/.universe-perf.tmp.mjs` and change its import to `@playwright/test`. Run `node .universe-perf.tmp.mjs http://localhost:3126 ''` (Rabdi) and `... tiramisu`, each also with `THROTTLE=4`, then delete the file. The board's acceptance can quote the table above.

```js
// T28: measure the Decode universe view. Usage: node universe-perf.mjs <baseUrl> <network|''> [headed]
// Installed Chrome via Playwright (no playwright install). Prints one JSON line.
import { chromium } from "playwright-core";

const [base, network, headed] = process.argv.slice(2);
const url = `${base}/decode${network ? `?network=${network}` : ""}`;
const browser = await chromium.launch({ channel: "chrome", headless: headed !== "headed", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
if (process.env.THROTTLE) { const cdp = await page.context().newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.THROTTLE) }); }

await page.addInitScript(() => {
  const w = window;
  w.__perf = { calls: 0, frames: [], long: [], firstDraw: null };
  for (const C of [w.WebGLRenderingContext, w.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const m of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const f = C.prototype[m];
      if (!f) continue;
      C.prototype[m] = function (...a) { w.__perf.calls++; if (w.__perf.firstDraw === null) w.__perf.firstDraw = performance.now(); return f.apply(this, a); };
    }
  }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__perf.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
  let last = performance.now(), lastCalls = 0;
  const tick = (t) => { w.__perf.frames.push([Math.round(t), +(t - last).toFixed(1), w.__perf.calls - lastCalls]); last = t; lastCalls = w.__perf.calls; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});

const wait = (ms) => page.waitForTimeout(ms);
const mark = () => page.evaluate(() => performance.now());
const window_ = async (from, to) => page.evaluate(([a, b]) => {
  const f = window.__perf.frames.filter(([t]) => t >= a && t < b).slice(1);
  const dts = f.map((x) => x[1]).sort((x, y) => x - y);
  const q = (p) => dts[Math.min(dts.length - 1, Math.floor(p * dts.length))] ?? null;
  const long = window.__perf.long.filter(([t]) => t >= a && t < b);
  return { fps: +(f.length / ((b - a) / 1000)).toFixed(1), p50ms: q(0.5), p95ms: q(0.95), maxms: dts.at(-1) ?? null, drawCallsPerFrame: f.length ? Math.round(f.reduce((s, x) => s + x[2], 0) / f.length) : null, longTasks: long.length, longMsTotal: long.reduce((s, x) => s + x[1], 0) };
}, [from, to]);

const t0 = Date.now();
const resp = await page.goto(url, { waitUntil: "load" });
const loadMs = Date.now() - t0;
const htmlBytes = (await resp.body()).length;
await page.waitForSelector("canvas", { timeout: 60_000 });
const firstDraw = await page.evaluate(() => window.__perf.firstDraw);
const gpu = await page.evaluate(() => { const c = document.createElement("canvas").getContext("webgl"); const d = c?.getExtension("WEBGL_debug_renderer_info"); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : "unknown"; });

// Start-up: the intro builds the map in five steps (~6 s), then the layout cools for up to 9 s.
let a = await mark(); await wait(7000); const intro = await window_(a, await mark());
a = await mark(); await wait(10000); const settle = await window_(a, await mark());
a = await mark(); await wait(5000); const idle = await window_(a, await mark());

// Drag to orbit across the centre of the canvas for 4 s.
const box = await page.locator("canvas").first().boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
a = await mark();
await page.mouse.move(cx, cy); await page.mouse.down();
for (let i = 0; i < 80; i++) { await page.mouse.move(cx + Math.sin(i / 8) * 300, cy + Math.cos(i / 10) * 120); await wait(50); }
await page.mouse.up();
const drag = await window_(a, await mark());

// Zoom with the wheel for 3 s.
a = await mark();
for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, i < 15 ? -120 : 120); await wait(100); }
const zoom = await window_(a, await mark());

// Map search fly-to: first search box result, if the page has one.
let fly = null;
const search = page.getByRole("combobox").or(page.getByPlaceholder(/search|find/i)).first();
if (await search.count()) {
  await search.click(); await search.fill("a"); await wait(400);
  a = await mark(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait(3000);
  fly = await window_(a, await mark());
}

// Select a project (click the centre) and time the rebuild of every node object.
a = await mark(); await page.keyboard.press("Escape"); await page.mouse.click(cx, cy); await wait(2500);
const select = await window_(a, await mark());

const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null));
console.log(JSON.stringify({ url: url.replace(base, ""), gpu, htmlBytes, loadMs, firstDrawMs: firstDraw && Math.round(firstDraw), intro, settle, idle, drag, zoom, fly, select, jsHeapMB: mem }));
await browser.close();
```
- **Arkiv feedback:** none; this is app-side.
- **Next owner:** Orchestrator: take the options to the owner; open build rows for the chosen ones.


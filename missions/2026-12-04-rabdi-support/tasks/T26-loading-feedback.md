# T26 — Loading feedback when switching tabs (A27)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/loading-feedback, worktree ~/dev/worktrees/arkiv-agent-loading-feedback (from main; never push)

## Inputs
- Owner (A27): switching Insights → Catalogue on Rabdi shows ~5 s of shimmer only; wants more feedback, with a text description of what is loading
- Code: apps/arkiv-agent/app/loading.tsx (one shared skeleton, no text); app/catalogue/page.tsx (force-dynamic, full catalogue server-rendered); same pattern on the other tabs
- Owner design rules: plain words, the network named, theme tokens only (light and dark), no layout jump when the page arrives

## Milestones
- [x] Measure the Rabdi and Tiramisu Insights → Catalogue switch (server time, payload size, client render) and record where the ~5 s goes
- [x] Per-tab loading state with a visible, screen-reader-announced line saying what is loading and on which network (e.g. "Loading the Rabdi catalogue · 1,889 datasets"), and a calmer progress cue if the wait passes ~1.5 s; keep the skeleton shape matching each page
- [x] If the measurement shows a safe cut (payload size, repeated work), make it or list it in the handoff with numbers; no behaviour change to the catalogue
- [x] Gate green; handoff with before/after timings

## Acceptance criteria
- [ ] Each top-bar tab's loading state names what is loading and the network; the text has role="status" (announced once)
- [ ] Works in light and dark, at 375 px and desktop; respects prefers-reduced-motion
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T15:31Z claimed (board 649bcd4). Worktree data/ has read-only copies of the Rabdi and Tiramisu indexes.
- 2026-12-05T15:36Z measured (production build, this Mac). Server time for the client switch (RSC request) and payload:

  | Request | Before | Payload |
  | --- | --- | --- |
  | Rabdi Insights (RSC) | 0.09 s | 54 KB |
  | Rabdi Catalogue (RSC) | 9.2 to 10.4 s, every time | 1.78 MB |
  | Rabdi Catalogue (full HTML, cache fresh) | 0.33 to 0.41 s | 8.9 MB |
  | Tiramisu Catalogue (RSC) | 0.02 s | 425 KB |

  Where the time goes: the catalogue rebuild (packages/catalogue/src/load.ts `build`) takes ~10.6 s on Rabdi and ~1.4 s on Tiramisu, synchronously on the server's only thread: reading 3.1M attribute rows (5.4 s) and `buildDatasets` over 223k records (5.4 s); entities 0.3 to 1.3 s, busy owners 0.4 s. Two faults made every Rabdi switch pay it: (1) the cache was stamped with the build's start time, so a 10 s build was already stale when it finished and the next request started another, back to back; (2) the stale rebuild ran in `setImmediate`, which fires before the streamed page that found the cache stale has finished, so that very response waited for the rebuild. Client render is not the cost: the RSC payload arrives and paints in well under a second once the server answers.
- 2026-12-05T15:40Z safe cut made, no catalogue behaviour change (same data, same 10 s freshness rule): stamp the cache when the build ends, and start a stale rebuild 1 s after answering (setTimeout) instead of setImmediate. After: Rabdi Catalogue (RSC) 0.12 to 0.84 s, including after 12 s idle (stale cache). Remaining: a request that lands during a rebuild (it starts 1 s after a stale read and blocks ~10 s) still waits; measured 10.3 s for a click in that window, and a Tiramisu request waited 3.5 s behind a Rabdi rebuild. While the Rabdi catalogue tab is open its 5 s poll keeps this to roughly one 10 s block per ~20 s (before: blocked nearly all the time).
- 2026-12-05T15:44Z per-tab loading states: app/{catalogue,catalogue/[id],insights,financials,ask,decode}/loading.tsx on one client component (components/shell/page-loading.tsx), copy in lib/loading-copy.ts (unit tested). Each shows the page's real heading, the line "Loading the Rabdi catalogue…" (etc.) in the description's place, a sr-only role="status" filled once after mount (announced once), and the page's skeleton shape; past 1.5 s the main block shows a progress sweep and "Still working: …" naming the network. Root app/loading.tsx uses the same component ("Loading the page on Rabdi"). Checked in the preview: status line at ~100 ms, slow cue at 1.5 s; heading, line and first tile row land within 0 px of the real page on Catalogue, Insights, Financials and Ask (Decode keeps its two-line description height below 1280 px); light and dark, 375 px and desktop; `.progress-sweep` is display:none under prefers-reduced-motion (the shimmer already stops).

- 2026-12-05T15:52Z gate: unit 786 passed, typecheck, build green; e2e 50/53 (the same 3 environment failures as main: financials calculator, price chart x2). No new dependencies. No Arkiv friction found (the cost is in ArkivAgent's own catalogue build), so no arkiv-feedback entry.

## Handoff
- **Candidate:** branch feat/loading-feedback (implementation 8ada014). Board a8dde2c at 3/4 before this handoff.
- **What changed:** per-tab loading states (each top-bar tab plus dataset pages and the root fallback) that name what is loading and the network, role="status" announced once, matching skeletons, and a progress sweep with a still-working line past 1.5 s. Catalogue cache fix in packages/catalogue/src/load.ts (stamp at build end; stale rebuild 1 s after answering).
- **Timings (Rabdi Insights -> Catalogue, client switch):** before 9.2 to 10.4 s every time; after 0.12 to 0.84 s. Tiramisu unchanged (0.02 s warm, 1.9 s cold first build).
- **Not fixed, with numbers (needs a decision):** the ~10.6 s Rabdi rebuild still blocks the server while it runs, so a click in that window waits up to ~10 s (the loading state's slow cue covers it). Cuts, in order of value: (1) run the build off the main thread (worker_threads) or (2) make it incremental from the change feed: removes the block entirely; (3) the attribute read is 5.4 s for 3.1M rows: select only the attributes the build infers from; (4) the Rabdi catalogue page ships 8.9 MB of HTML (1.78 MB RSC) because every dataset row is server-rendered: paginating or virtualising the list is a catalogue behaviour change.
- **Deviations:** none from the brief. The loading line has no dataset count ("1,889 datasets" in the example): the count lives in the catalogue build this state is waiting for, so showing it would need another read; left out.
- **Follow-up noticed (not done):** the catalogue's own refresh bar (catalogue-view.tsx) uses an inline progress animation that ignores prefers-reduced-motion; `.progress-sweep` now exists for it. The top bar's sync status still overflows horizontally on narrow desktop widths (pre-existing on main).
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board aa38d1a).
- **Notify result:** queued, watcher live, message 0C3C97B9-F189-444B-811A-78C996D340E7.

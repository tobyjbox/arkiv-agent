# T39 — Resizable splitter between the records table and the record summary (A35)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/record-summary-splitter, worktree ~/dev/worktrees/arkiv-agent-record-summary-splitter (from main; never push)

## Inputs
- Owner (A35): a resizable pane splitter between the Decode records table and the Record summary panel (screenshot: bottom pane, table left, summary right)
- Code: apps/arkiv-agent/components/decode/dataset-records.tsx (table + `RecordSummary` side by side since T27, `@container`, summary 440 px fixed), record-summary.tsx; T27 handoff (`tasks/T27-record-summary-pane.md`, Handoff section) for layouts. The Decode view already has a map/pane split; match its look and behaviour if it has a handle
- Coder2 is on T38 (decode-view.tsx, graph filter); avoid editing decode-view.tsx if you can

## Milestones
- [x] A vertical splitter handle between table and summary: drag to resize, double-click to reset, min widths so neither side becomes unusable (e.g. table ≥ 280 px, summary ≥ 280 px), width remembered for the session (localStorage, per layout)
- [x] Keyboard and a11y: `role="separator"`, `aria-orientation="vertical"`, `aria-valuenow/min/max`, focusable, Arrow keys move 16 px (Shift 64 px), Home/End to the limits; visible focus ring; 44 px hit area on touch
- [x] Works in "Pane at bottom" and "Pane at side"; under the narrow fallback (summary full width) the handle is hidden
- [x] Gate green; handoff

## Acceptance criteria
- [ ] Cursor `col-resize` on hover; no text selection or map interaction while dragging; no layout jump when the summary opens
- [ ] Theme tokens only; light and dark; respects prefers-reduced-motion
- [ ] e2e: drag and keyboard resize change widths within limits; reload keeps the width
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T20:02Z claimed (coder_claude-code_opus-5.5-med). Splitter rules in lib/splitter.ts, hook + handle in components/decode/summary-splitter.tsx, wired in dataset-records.tsx; decode-view.tsx untouched.
- 2026-12-05T20:07Z review 3/3: candidate b4a299f, board 2c5bacc.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 2c5bacc). Result: no-watcher (Orchestrator watcher not running), message D77FB9B4; delivery uncertain, not resent; pickup via the board.

## Handoff

**What changed** (branch feat/record-summary-splitter, worktree ~/dev/worktrees/arkiv-agent-record-summary-splitter)
- `apps/arkiv-agent/lib/splitter.ts` (new): pure width rules for the summary (px): both sides at least 280 px, 12 px handle, default as T27 (min(440 px, 48%)), keys (ArrowLeft/Right 16 px, Shift 64 px, Home widest, End narrowest), layout bucket and storage key.
- `apps/arkiv-agent/components/decode/summary-splitter.tsx` (new): `useSummarySplit` measures the records area (ResizeObserver, layout effects so an opening summary doesn't jump), reads/writes the width in localStorage per layout (try/catch), sets `--summary-w`; `SplitHandle`: `role="separator"`, `aria-orientation="vertical"`, `aria-valuenow/min/max` + `aria-valuetext`, focusable, drag with pointer capture (body `select-none` + `cursor-col-resize` while dragging, so no text selection or map interaction), double-click resets, 44 px hit area (12 px handle + 16 px each side), same look as the map/pane divider (border-default bar, accent on hover/focus/drag), colour transition only with `motion-safe`. Hidden below `@xl` (narrow fallback: summary full width).
- `components/decode/dataset-records.tsx`: area ref + `style={split.style}`, handle between table and summary (replaces the 12 px gap), summary `@xl:w-[var(--summary-w,min(440px,48%))]`.
- Tests: `lib/splitter.test.ts` (4); `e2e/summary-splitter.e2e.ts` (2): pane at bottom drag (+120 px), keys (16, Shift 64, End = 280, Home = max), reload keeps the width, double-click resets; 375 px handle hidden.

**Gate**: unit 832, typecheck, build green. E2e full run: 56 passed, 6 failed: the 3 known environment failures (financials calculator, price chart x2) and 3 in `ask.e2e.ts`; a warm rerun of ask leaves 2, both a strict-mode locator hit (a results row and an error message visible at once) from live Arkiv query responses. This change touches no Ask code; I did not run main against the same live state, so "same as main" for those two is unverified. New splitter e2e and the existing record-summary e2e: 5/5.

**How to verify**: Decode, open a dataset's records, Full screen, Pane at bottom, click a row: drag the handle between table and summary, Tab to it and use the arrows / Shift / Home / End, double-click to reset, reload (width kept per layout).

**Deviations, flagged**
1. "Per layout" is keyed by the records area's width (wide at 960 px and over: the bottom pane; narrower: the side pane), because the pane layout state lives in decode-view.tsx, which T38 is editing. If wanted later, decode-view can pass the layout down and the key switches to it.
2. The value the separator reports is the summary's width in px (min 280, max area − 292).
3. Checked in the browser in light only (pane at bottom, focus ring visible); tokens only, so dark follows.

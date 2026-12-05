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
- [ ] A vertical splitter handle between table and summary: drag to resize, double-click to reset, min widths so neither side becomes unusable (e.g. table ≥ 280 px, summary ≥ 280 px), width remembered for the session (localStorage, per layout)
- [ ] Keyboard and a11y: `role="separator"`, `aria-orientation="vertical"`, `aria-valuenow/min/max`, focusable, Arrow keys move 16 px (Shift 64 px), Home/End to the limits; visible focus ring; 44 px hit area on touch
- [ ] Works in "Pane at bottom" and "Pane at side"; under the narrow fallback (summary full width) the handle is hidden
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Cursor `col-resize` on hover; no text selection or map interaction while dragging; no layout jump when the summary opens
- [ ] Theme tokens only; light and dark; respects prefers-reduced-motion
- [ ] e2e: drag and keyboard resize change widths within limits; reload keeps the width
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

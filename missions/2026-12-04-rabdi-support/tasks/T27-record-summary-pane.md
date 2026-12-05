# T27 — Decode record summary in a side pane inside the bottom pane (A28)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/record-summary-pane, worktree ~/dev/worktrees/arkiv-agent-record-summary-pane (from main; never push)

## Inputs
- Owner (A28): on Decode, with a dataset's records open in the bottom pane, clicking a row shows that record's summary in a pane on the right **of the bottom pane** (same height as the bottom pane, not full height), instead of a modal
- Code: components/decode/dataset-records.tsx (row click → `RecordDialog`), components/decode/record-dialog.tsx (modal content; used only here)
- Layout today: 3D map on top, bottom pane with the record table; "Pane at side" mode also exists, so handle both layouts

## Milestones
- [x] Row click opens the summary in a right-hand panel within the bottom pane; the table narrows beside it; the selected row is highlighted; clicking another row swaps the summary; a close button (and Esc) closes it
- [x] Reuse the dialog's content (no lost fields or links); remove the modal path
- [x] Works with "Pane at side" too (stack or sensible fallback; say which in the handoff), at 375 px (fallback allowed, e.g. full-width panel within the pane), light and dark
- [x] Keyboard: rows reachable and activated with Enter; focus moves to the panel on open and back to the row on close
- [x] Gate green; handoff with a screenshot description of both layouts

## Acceptance criteria
- [x] No modal opens from a record row; the summary panel never exceeds the bottom pane's height
- [x] Unit or e2e test covers open, swap and close (update decode e2e if it relied on the dialog)
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05 coder2: claimed (1ed5a48); implemented 037bc12; gate green; browser-checked both layouts, light and dark.

## Handoff
**Branch:** feat/record-summary-pane (not pushed). **Implementation:** 037bc12.

**What changed**
- `components/decode/record-dialog.tsx` → `record-summary.tsx`: `RecordDialog` (modal `<dialog>`) is now `RecordSummary`, a `<section>` region named "Record summary". Its content is unchanged: create transaction, fee and gas, record, payload preview, attributes, later changes and explorer links. The modal path is gone; it had no other users.
- `components/decode/dataset-records.tsx`: the table and the summary share one row inside the pane (`@container`, Tailwind v4 built-in, no new dependency). The selected row gets an accent tint and left bar, and its button gets `aria-current`. Clicking another row swaps the summary. Close or Esc closes it, and focus returns to the row's button. Focus moves to the summary heading on open. The caption now reads "click a row for its summary".
- `components/decode/decode-view.tsx`: full screen's Esc listener skips an Escape already handled (`defaultPrevented`). Next mounts React on `document`, so `stopPropagation` alone could not stop Esc from leaving full screen as well.

**Layouts (screenshot descriptions)**
- **Full screen, Pane at bottom (1440×900):** the table takes the left of the bottom pane (922 px). The summary is a 440 px panel on the right with the same top and bottom as the table, inside the pane (pane 197 px tall). It scrolls inside itself. Dark: teal row tint. Light: coral row tint.
- **Full screen, Pane at side (708 px pane):** still side by side: table about 334 px, summary about 320 px, both the pane's full height.
- **Page layout (380 px side pane) and 375 px:** the pane is under 576 px (`@xl`), so the summary takes the pane's full width and the table hides until Close or Esc. This is the fallback the task allows. At 375 px there is no horizontal overflow.

**Checks**
- New `e2e/record-summary.e2e.ts` (3 tests): open, swap and Esc close in full screen with the pane at bottom, including bounds within the pane, no dialog, focus, and full screen kept. Enter opens and Close returns focus in the page layout. 375 px has no overflow. No existing e2e used the dialog.
- vitest 783/783, typecheck green, build green, e2e 56/56 (the 53 existing all pass, plus the 3 new).
- No new dependencies. No Arkiv friction found (the slow Rabdi record read is already F14).

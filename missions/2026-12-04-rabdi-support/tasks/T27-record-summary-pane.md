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
- [ ] Row click opens the summary in a right-hand panel within the bottom pane; the table narrows beside it; the selected row is highlighted; clicking another row swaps the summary; a close button (and Esc) closes it
- [ ] Reuse the dialog's content (no lost fields or links); remove the modal path
- [ ] Works with "Pane at side" too (stack or sensible fallback; say which in the handoff), at 375 px (fallback allowed, e.g. full-width panel within the pane), light and dark
- [ ] Keyboard: rows reachable and activated with Enter; focus moves to the panel on open and back to the row on close
- [ ] Gate green; handoff with a screenshot description of both layouts

## Acceptance criteria
- [ ] No modal opens from a record row; the summary panel never exceeds the bottom pane's height
- [ ] Unit or e2e test covers open, swap and close (update decode e2e if it relied on the dialog)
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

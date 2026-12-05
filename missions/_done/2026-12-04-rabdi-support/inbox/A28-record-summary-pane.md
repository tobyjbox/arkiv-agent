---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T15:35:03Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A28
updated: 2026-12-05T15:35:03Z
---

# amend · Decode record summary in a side pane, not a modal

## Instruction
"on this screen I want to click a row and have a pane on the right show the summary instead of a modal for that specific row. The summary pane should appear in the bottom pane area on the right, not full height." (screenshot: Decode map full screen, dataset canton-venues.log open in the bottom pane, record table)

## Context
- 2026-12-05T15:35:03Z Rows in components/decode/dataset-records.tsx open RecordDialog (components/decode/record-dialog.tsx, a modal); it's used only there.

## Orchestrator response
- 2026-12-05T15:35:03Z Accepted. New row T27 (Coder2, fast). Changes: BOARD.md, tasks/T27-record-summary-pane.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2.

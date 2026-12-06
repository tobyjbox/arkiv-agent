---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-06T21:54:32Z
target: 2026-12-06-map-labels
kind: amend
status: done
alias: A48
updated: 2026-12-06T21:54:32Z
---

# amend · Catalogue: Hide load generators as a toggle

## Instruction
"there is no way to enabled \"hide load generators\" filter once it is removed. Make this a toggle somehow" (screenshot: Catalogue with no active filters, load-generator rows such as ecm.provider.assessment.v3 showing).

## Context
- 2026-12-06T21:54:32Z `components/catalogue/catalogue-view.tsx:86` renders the "Hide load generators" chip only while `!view.showLoadGen`; removing it sets `showLoadGen: true` (URL `lg=1`) and no control turns it back on.

## Orchestrator response
- 2026-12-06T21:54:32Z Accepted. New row T02 (Coder2, fast). Changes: BOARD.md, tasks/T02-load-generator-toggle.md, PLAN.md ## Amendments, MISSION_LOG.md.

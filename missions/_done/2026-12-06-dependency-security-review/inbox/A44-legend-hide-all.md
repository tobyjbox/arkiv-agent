---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-06T12:15:50Z
target: 2026-12-06-dependency-security-review
kind: amend
status: done
alias: A44
updated: 2026-12-06T12:15:50Z
---

# amend · Decode map colour key: a Hide all toggle

## Instruction
"add a hide all toggle to here" (screenshot: the map's colour key, the purpose list from "AI agents and compute" to "Unclear", plus "Mostly broken links").

## Context
- 2026-12-06T12:15:50Z The key is in components/decode/decode-view.tsx (about l.198-215, `off` set and `toggle`). A "Show all" link appears only once something is hidden; there's no way to hide everything at once (to then show one colour).

## Orchestrator response
- 2026-12-06T12:15:50Z Accepted. New row T12 (Coder, fast, after T01 in Coder's queue). Changes: BOARD.md, tasks/T12-legend-hide-all.md, PLAN.md ## Amendments, MISSION_LOG.md.

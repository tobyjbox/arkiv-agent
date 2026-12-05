---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T20:16:54Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A40
updated: 2026-12-05T20:16:54Z
---

# amend · universe map: never a non-human-readable planet label

## Instruction
"no dont hide labels use the inferred name and NOT the non humand readable. On the planet view." / (fallback when no inferred name) "weak guess then truncated uuid"

## Context
- 2026-12-05T20:16:54Z Main (T38) already shows the inferred name (confidence >= 0.5) on map hubs. On Rabdi 132 map planets still have none: 30 UUID labels with no guess at all, 102 linked bare wallets (37 of all 187 wallets have a guess below 0.5).

## Orchestrator response
- 2026-12-05T20:16:54Z Accepted. Labels stay visible (owner declined hiding them). New row T43 (Coder2, fast, after T40). Changes: BOARD.md, tasks/T43-map-fallback-labels.md, PLAN.md ## Amendments, MISSION_LOG.md.

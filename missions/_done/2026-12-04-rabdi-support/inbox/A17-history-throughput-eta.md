---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T10:20:48Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A17
updated: 2026-12-05T10:20:48Z
---

# amend · history badge throughput and ETA

## Instruction
"can we enrich that top bar a bit please to show throughput and projected completion time"

## Context
- 2026-12-05T10:20:48Z Said while watching the first local Rabdi backfill: the top-bar badge shows "History loading · 2%" with a tooltip (last sync, block, check interval). Observed rate ~170 blocks/s, ~2.5 h left for the block walk.

## Orchestrator response
- 2026-12-05T10:20:48Z Accepted. New row T15 (Coder, fast): add throughput (blocks/s) and projected completion time to the top-bar history badge and its tooltip while history is loading. Changes: BOARD.md (T15 row), tasks/T15-history-eta.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder. The decode-bar fixes raised in the same conversation are not part of this item (owner has not decided them).

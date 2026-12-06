---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-06T12:14:18Z
target: 2026-12-06-dependency-security-review
kind: amend
status: done
alias: A42
updated: 2026-12-06T12:14:18Z
---

# amend · start the performance follow-ups in parallel

## Instruction
"can we start work on the performance followups in parallel"

## Context
- 2026-12-06T12:14:18Z Three follow-ups were left open by the Codex squad's handoff, plus docs/performance-followups-2026-12-06.md: incremental Catalogue refresh (the worker still rebuilds fully on a stale snapshot), Rabdi history replay (bulk receipts or historical logs; about 26% fewer RPC calls if receipts halve; endpoint support unverified), and change-feed polling (the partial index already cut the median read from 104 ms to 4.7 ms; profile concurrent polls and a growing decode queue first). The Decode rendering item has mostly shipped (63becfc); rings and links stay separate draws, revisited only if a profile warrants it.

## Orchestrator response
- 2026-12-06T12:14:18Z Accepted. These are outside the dependency mission's scope but filed here so they run alongside it. New rows: T08 Catalogue incremental refresh (Coder2, frontier, after T07); T09 Rabdi history replay spike (QA, fast, now); T10 change-feed polling profile (Coder, fast, after T01). Each starts by measuring; any build beyond that comes back to the owner. Changes: BOARD.md, tasks/T08-T10, PLAN.md ## Amendments, MISSION_LOG.md.

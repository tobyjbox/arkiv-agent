---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T13:33:59Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A25
updated: 2026-12-05T13:33:59Z
---

# amend · domain heuristics: quotes, swaps and settlement are finance

## Instruction
"for the project canton-venues, this is finance domain. Anything that is data for quotes or swaps or settlement is finance. Please add this to the domain heuristics for projects."

## Context
- 2026-12-05T13:33:59Z Domain heuristics are the keyword vote in packages/decode/src/purpose.ts (ARCHETYPES). The finance list is lending-only (loan, invoice, interest...). Quote and swap vocabulary is missing, and words like price, bid, offer, order vote for marketplace, so trading projects can land there.

## Orchestrator response
- 2026-12-05T13:33:59Z Accepted. New row T24 (Coder2, fast). Changes: BOARD.md, tasks/T24-finance-domain-heuristics.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2.

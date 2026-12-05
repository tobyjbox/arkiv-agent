---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T08:16:02Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A15
updated: 2026-12-05T08:16:02Z
---

# amend · no axe-core (T12 check 11)

## Instruction
"Skip axe core now and in the future."

## Context
- 2026-12-05T08:16:02Z Asked by Coder2 (T12): add dev dependency @axe-core/playwright for design/09 check 11 (automated contrast check per page in light). Orchestrator assessed it low risk (no advisories, no install scripts, signed provenance); owner declined.

## Orchestrator response
- 2026-12-05T08:16:02Z Accepted. T12: no axe-core or @axe-core/playwright (or any other new dependency) for check 11. Check 11 is not run as an automated per-page scan; the handoff lists it as "skipped per A15" and cites the existing token contrast unit tests (theme-tokens.test.ts) as the remaining contrast cover. Changes: tasks/T12-theme-switch.md (## Amendments), PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2. Standing rule ("in the future") recorded in AGENTS.md by owner's live instruction.

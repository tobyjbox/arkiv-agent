---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T11:09:30Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A22
updated: 2026-12-05T11:09:30Z
---

# amend · spike: Mumbai DevConn hackathon cohort on Rabdi

## Instruction
"why arent we tracking cohorts on rabdi please?" / "the Mumbai hackathon was done on rabdi afaik" / "yes adda spike for Mumbai DevConn cohort task"

## Context
- 2026-12-05T11:09:30Z Finding: packages/pulse/src/event-cohorts.json is empty (no event cohorts on any network); app/insights/page.tsx:99 shows "ArkivAgent has cohort data for Tiramisu only" on every other network, which is wrong. Automatic "started in week" cohorts already work on Rabdi.

## Orchestrator response
- 2026-12-05T11:09:30Z Accepted as a spike. New row T22 (QA, fast): find public, citable sources for the Mumbai DevConn hackathon (date, network, participating projects and how to match them to Rabdi project labels or wallets), and propose the per-network event cohort data shape and the notice fix. A build row follows from its findings with owner OK. Changes: BOARD.md, tasks/T22-mumbai-cohort-spike.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to QA.

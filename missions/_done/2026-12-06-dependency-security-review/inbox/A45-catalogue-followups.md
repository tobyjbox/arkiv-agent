---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-06T17:09:21Z
target: 2026-12-06-dependency-security-review
kind: amend
status: done
alias: A45
updated: 2026-12-06T17:09:21Z
---

# amend · T08: turn incremental refresh on; implement both follow-ups

## Instruction
"Merge, turn it on" (T08 gate), then "and implement the two followups".

## Context
- 2026-12-06T17:09:21Z T08 handoff follow-ups: (1) speed up the full Catalogue build by indexing live records by project base once, so `readBack` stops scanning every live record per dataset (about 4.9 s of 5.5 s `buildDatasets` on Rabdi); (2) make the live change feed complete: announce late decodes and write feed rows for catch-up spans.

## Orchestrator response
- 2026-12-06T17:09:21Z Accepted. T08 merged 5b1e00e; CATALOGUE_INCREMENTAL=1 set for the :3140 launch (takes effect at the next restart). New rows T14 (Coder2, frontier: full-build readBack index, plus incremental refresh on by default) and T15 (Coder, frontier, after T13: change-feed completeness). Changes: BOARD.md, tasks/T14, tasks/T15, PLAN.md ## Amendments, MISSION_LOG.md.

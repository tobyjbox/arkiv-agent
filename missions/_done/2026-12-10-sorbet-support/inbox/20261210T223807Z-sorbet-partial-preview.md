---
inbox_version: 1
from: Toby
created: 2026-12-10T22:38:07Z
target: 2026-12-10-sorbet-support
kind: amend
status: done
priority: high
alias: A54
updated: 2026-12-11T09:46:27Z
---

# amend · sorbet-support

## Instruction
but can we ship the front end changes so I can visualise the data we have processed so far for Sorbet ?

## Context
- 2026-12-10T22:38:07Z Filed by the orchestrator from Toby's chat message (words verbatim). Profile run at 93% (14.58M of 15.71M), last partitions straggling; T06 code (catalogue, live pages, seed summary, Decode input) is on feat/seed-profiler, gate green at 1f0ad4e, not yet reviewed.

## Orchestrator response
- 2026-12-10T22:38:07Z Seen as A54. Accepted as a preview, not a merge: T06 (coder) builds a preview of feat/seed-profiler on :3102 against a consistent snapshot of the partial run (sqlite backup of the facets DB plus a profile written from the run state so far, figures tagged sampled/partial), without stopping or slowing the run. Main, the app on :3101 and data/ stay untouched; normal review, merge and deploy follow when the run completes.
- 2026-12-11T09:46:27Z Done: mission closed; Sorbet live on the local stack (:3101).

---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T15:35:37Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A29
updated: 2026-12-05T15:35:37Z
---

# amend · spike: Decode universe view is slow on Rabdi

## Instruction
"the universe view in data insights is quite slow and laggy now - presumably because rabdi has more data in it thatn tiramisu. Identify performance improvements and I will choose."

## Context
- 2026-12-05T15:35:37Z Rabdi's map holds ~796 projects and ~1,885 datasets vs Tiramisu's ~168 projects. Code: apps/arkiv-agent/components/decode/graph-3d.tsx, graph-scene.ts, records-cloud.ts, decode-view.tsx.

## Orchestrator response
- 2026-12-05T15:35:37Z Accepted as a spike (measure and list options; owner chooses; no code). New row T28 (QA). Build rows follow the owner's choice. Changes: BOARD.md, tasks/T28-universe-perf-spike.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to QA.

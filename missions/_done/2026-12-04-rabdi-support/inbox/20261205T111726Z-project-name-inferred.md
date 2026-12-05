---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T11:17:26Z
target: 2026-12-04-rabdi-support
kind: new-mission
status: done
alias: A23
updated: 2026-12-05T15:41:52Z
---

# new-mission · Project Name Inferred

## Instruction
"add to the backlog a Project name deriver. For all projects that dont have a human readable project name, we can infer a name from their data. This can be used throughout the application as Project Name Inferred. Add this to the backlog for planning."

## Context
- 2026-12-05T11:17:26Z Raised from the Decode project picker (By domain view), where many projects show only a shortened creator wallet (e.g. 0x532c…b047, 0xea30…bb2c). On Rabdi most projects have no project label attribute, so the catalogue groups them by creator wallet (T22 spike). Candidate signals: dataset name prefixes (e.g. "axis.*", "bid3.*"), attribute names and values, and hub ecosystem listings (T22 matched several by prefix). Must be clearly marked as inferred wherever shown.

## Orchestrator response
- 2026-12-05T11:17:26Z Seen as A23. Backlog for planning, not this mission. Held behind A16 (dependency security review, next mission); planned when the owner picks it: then the Orchestrator scaffolds BRIEF.md (this Instruction verbatim) and PLAN.md and stops at the owner's PLAN.md approval gate.
- 2026-12-05T15:41:52Z Owner: "we put an item on the backlog about project name inference. Lets pick that up". Picked up ahead of A16, as an amendment to the open mission 2026-12-04-rabdi-support (workers and worktrees already running) instead of a new mission. Plan gate kept: T29 (Coder, frontier) designs and evaluates the inference rules and T30 (UX designer) specs how inferred names are shown; build rows follow the owner's approval of both.

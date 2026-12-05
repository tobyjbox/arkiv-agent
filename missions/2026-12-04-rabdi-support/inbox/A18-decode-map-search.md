---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T10:49:56Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A18
updated: 2026-12-05T10:49:56Z
---

# amend · search on the decode universe map

## Instruction
"on the data insights universe view - we need a Search field that I can type "canton" or some string into and that finds the cluster of planets and zooms into it"
"witha dropdown search match UI like we have done before"

## Context
- 2026-12-05T10:49:56Z Orchestrator reads "universe view" as the Arkiv-Decode 3D map (components/decode/graph-3d.tsx), where selecting a project already flies the camera to its hub. "Like we have done before": the ⌘K command palette and network picker dropdown patterns.

## Orchestrator response
- 2026-12-05T10:49:56Z Accepted. New row T16 (Coder2, frontier): search combobox on the decode 3D map; typing filters matching projects and datasets in a dropdown; choosing one selects it and zooms the camera to its cluster. Changes: BOARD.md (T16 row), tasks/T16-decode-map-search.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2.

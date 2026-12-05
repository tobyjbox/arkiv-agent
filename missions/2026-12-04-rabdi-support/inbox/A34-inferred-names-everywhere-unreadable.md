---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T19:50:46Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A34
updated: 2026-12-05T19:50:46Z
---

# amend · use the inferred name whenever a project's name isn't human-readable

## Instruction
"Use inferred name of project name is not humans readable." (answering: should projects with an inferred name show on the Decode map by default?)

## Orchestrator reading
- On the Decode map, a project with a displayable inferred name counts as named: it shows by default like a labelled project (not hidden behind "Unlabelled wallets").
- The same rule for real labels that aren't human-readable (e.g. hex, a UUID, a hash-like token): treat them as unnamed, so the inferred name (marked ≈) is shown and the raw label stays available as evidence. Today only wallet-grouped projects get inferred names.

## Orchestrator response
- 2026-12-05T19:50:46Z Accepted. New row T38 (Coder2, fast). Changes: BOARD.md, tasks/T38-inferred-when-unreadable.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2.

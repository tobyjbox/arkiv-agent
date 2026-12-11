---
inbox_version: 1
from: Toby
created: 2026-12-10T18:00:12Z
target: 2026-12-10-sorbet-support
kind: amend
status: done
priority: normal
alias: A52
updated: 2026-12-11T09:46:27Z
---

# amend · sorbet-support

## Instruction
if we can get this down to summary level, then for payloads query from the chain on the fly that could work . We need all the core features of the arkiv agent to work - especially the Arkiv Decode space universe view. If you can find a way to do this with a few Gigabytes of local storage then go ahead and implement it please and deploy it locally so I can see it.

## Context
- 2026-12-10T18:00:12Z Filed by the orchestrator from Toby's chat message (words verbatim).

## Orchestrator response
- 2026-12-10T18:00:12Z Seen as A52. Accepted: conditional PLAN approval. Design = summary-level local copy for Sorbet's seeded set, payloads read from the chain on demand. Gate: T08 shows all core features working (Decode universe view named) within a few GB (orchestrator reads this as <= 5 GB for Sorbet). If met, orchestrator rewrites the task list from T08, releases it and deploys to the local stack without asking again; if not met, back to Toby.
- 2026-12-11T09:46:27Z Done: mission closed; Sorbet live on the local stack (:3101).

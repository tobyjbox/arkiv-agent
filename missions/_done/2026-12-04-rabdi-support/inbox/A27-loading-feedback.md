---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T15:31:23Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A27
updated: 2026-12-05T15:31:23Z
---

# amend · clearer loading feedback when switching tabs

## Instruction
"switching from Insights tab to Catalogue, creates a 5 second lag with animations. I want more user feedback during this time - potentially with textual description of what is loading somewhere" (screenshot: Rabdi, Catalogue, shimmer skeleton only)

## Context
- 2026-12-05T15:31:23Z One shared skeleton (apps/arkiv-agent/app/loading.tsx) with no text serves every tab. Catalogue is force-dynamic and server-renders the whole catalogue (its comment says "megabytes"); Rabdi has about 1,900 datasets, so the wait is longest there.

## Orchestrator response
- 2026-12-05T15:31:23Z Accepted. New row T26 (Coder, fast): per-page loading text (what is loading, on which network), plus a measurement of where the Rabdi catalogue's ~5 s goes and any safe cut. Changes: BOARD.md, tasks/T26-loading-feedback.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder.

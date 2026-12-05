---
status: accepted
alias: A14
kind: amendment
target: 2026-12-04-rabdi-support
from: owner (in chat, filed by Orchestrator)
created: 2026-12-05T00:52:26Z
---

## Request
Owner's answer to "Add a Coder task to fix the decode e2e test that already fails on main?": "Yes, add it".

## Decision
Accepted. T13 (Coder, ready now, no dependencies): fix the pre-existing failure at apps/arkiv-agent/e2e/decode.e2e.ts:52 (test expects phase "decoding" with 3 waiting; lib/decode-progress.ts returns "nearly-done" under 50 waiting). Needed for the done criterion "prod e2e green".

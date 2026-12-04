---
status: accepted
alias: A09
kind: amendment
target: 2026-12-04-rabdi-support
from: owner (in chat, filed by Orchestrator)
created: 2026-12-04T17:09:01Z
---

## Request
"spawn a new Coder2 agent for this squad, same as Coder, but with different name. Then give it some of the above tasks so we can go quicker."

## Decision
Accepted. New worker identity arkiv-agent_coder2_claude-code_opus-5.5-med (coder persona; effort med because a session I start can't run above my own effort, which is med). Re-plan for parallel work:
- New T09 (Coder2, ready now): Rabdi attribute decoding, split out of T04 (no dependency on T03).
- T04 (Coder) now depends on T03, T08 and T09.
- T05 reassigned to Coder2 and rewired to depend on T02 and T03 (not T04), so it runs alongside T04. The two meet at a history-status contract: T04 implements it, and T05 builds the UI against it.

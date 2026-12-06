---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T08:16:02Z
target: new
kind: new-mission
status: done
alias: A16
updated: 2026-12-06T12:08:13Z
---

# new-mission · dependency security review

## Instruction
"Make a note to perform dependency security review as the next mission more broadly."

## Context
- 2026-12-05T08:16:02Z Raised while assessing @axe-core/playwright (declined, A15). `pnpm audit` on main (a5c7123) reported 8 known advisories in existing dependencies, none in Playwright or axe: next (<=15.5.28, 3 moderate, runtime), cross-spawn (1 critical, 2 high, Windows-only, via prisma > @prisma/dev), ws (high, DoS, via @arkiv-network/sdk > viem > isows), effect (high, ReDoS, via prisma > @prisma/config). T07 did not run an audit. No minimumReleaseAge or exact pinning policy set in pnpm-workspace.yaml.

## Orchestrator response
- 2026-12-05T08:16:02Z Seen as A16. Held: this becomes the next mission once 2026-12-04-rabdi-support closes. At that point the Orchestrator scaffolds BRIEF.md (this Instruction verbatim) and PLAN.md and stops at the owner's PLAN.md approval gate; nothing is dispatched before that.
- 2026-12-06T12:08:13Z Accepted. Mission scaffolded at missions/2026-12-06-dependency-security-review (BRIEF.md, PLAN.md); stopped at the owner's PLAN approval gate. Nothing dispatched.

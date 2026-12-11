**Mission progress:** 4 tasks · 2 merged · 1 in progress (T03) · 1 ready (T04 security) · updated 2026-12-11T10:32:38Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-11T10:27:52Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | L2: validate seeded discriminator name | coder2 | fast | merged c234d8c | 0/2 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-11T10:32:38Z |
| T02 | I1: redact Ask raw error; RPC URL note | coder | fast | merged b3187be | 2/2 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-11T10:30:43Z |
| T03 | e2e debt: decode strict-mode, price-chart live price | qa | fast | claimed | 0/2 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-11T10:28:14Z |
| T04 | Security verify L2 + I1 | security | alt-frontier | claimed | 0/2 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T01, T02 | 2026-12-11T10:33:05Z |

**Notes:** 2026-12-11T10:32:38Z T04 released: verify L2 (c234d8c: packages/core/src/query.ts isQueryName/strLiteral, apps/arkiv-agent/lib/seeded.ts seededQueryFor) and I1 (b3187be: packages/ask/src/run.ts redactKeys, .env.example/README note) on main. Worktree ~/dev/worktrees/arkiv-agent-sec-followups (branch sec/followups).

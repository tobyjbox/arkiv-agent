**Mission progress:** 7 tasks · 2 ready (T01, T07) · 5 draft (T02, T03, T04, T05, T06) · updated 2026-12-06T12:13:27Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-06T12:11:25Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Dependency inventory (docs/security/deps-inventory.md) | coder | fast | ready | — | — | — | 2026-12-06T12:11:25Z |
| T02 | Dependency security review: advisories reachability, supply-chain posture | security_whitehat | alt-frontier | draft | — | — | T01 | 2026-12-06T12:11:25Z |
| T03 | Apply approved upgrades; audit clean or accepted in writing | coder | frontier | draft | — | — | T02, owner gate | 2026-12-06T12:11:25Z |
| T04 | Apply approved dependency policy; .pnpm-store out of repo; AGENTS.md section | coder2 | fast | draft | — | — | T02, owner gate | 2026-12-06T12:11:25Z |
| T05 | QA regression after upgrades and policy | qa | fast | draft | — | — | T03, T04 | 2026-12-06T12:11:25Z |
| T06 | Security re-check of fixes and final audit | security_whitehat | alt-frontier | draft | — | — | T03, T04 | 2026-12-06T12:11:25Z |
| T07 | Decode map: selected-view explainer link (A41) | coder2 | fast | claimed | 0/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-06T12:31:09Z |

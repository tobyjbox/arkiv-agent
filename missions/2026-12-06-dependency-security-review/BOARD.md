**Mission progress:** 12 tasks · 2 merged (T01, T07) · 2 accepted (T02, T10) · 2 in-progress (T03, T09) · 2 ready (T11, T12) · 4 draft (T04, T05, T06, T08) · updated 2026-12-06T12:38:59Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-06T12:11:25Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Dependency inventory (docs/security/deps-inventory.md) | coder | fast | merged e6d0041 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-06T12:22:51Z |
| T02 | Dependency security review: advisories reachability, supply-chain posture | security_whitehat | alt-frontier | accepted | 3/3 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T01 | 2026-12-06T12:25:15Z |
| T03 | Apply approved upgrades; audit clean or accepted in writing | coder | frontier | in-progress | 0/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T02 | 2026-12-06T12:33:53Z |
| T04 | Apply approved dependency policy; .pnpm-store out of repo; AGENTS.md section | coder2 | fast | draft | — | — | T03 | 2026-12-06T12:27:25Z |
| T05 | QA regression after upgrades and policy | qa | fast | draft | — | — | T03, T04 | 2026-12-06T12:11:25Z |
| T06 | Security re-check of fixes and final audit | security_whitehat | alt-frontier | draft | — | — | T03, T04 | 2026-12-06T12:11:25Z |
| T07 | Decode map: selected-view explainer link (A41) | coder2 | fast | merged a04917a | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-06T12:38:06Z |
| T08 | Catalogue incremental refresh: profile, prototype behind a flag (A42) | coder2 | frontier | draft | — | — | T07, T11 | 2026-12-06T12:14:54Z |
| T09 | Rabdi history replay spike: bulk reads, paired replay (A42) | qa | fast | in-progress | 1/4 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-06T12:33:44Z |
| T10 | Change-feed polling profile (A42) | coder | fast | accepted | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-06T12:33:42Z |
| T11 | Decode universe: more depth, not a flat plane (A43) | coder2 | fast | claimed | 0/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T07 | 2026-12-06T12:39:19Z |
| T12 | Decode map colour key: Hide all toggle (A44) | coder | fast | ready | — | — | T01 | 2026-12-06T12:22:51Z |

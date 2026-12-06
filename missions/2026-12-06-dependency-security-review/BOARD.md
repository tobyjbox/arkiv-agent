**Mission progress:** 16 tasks · 10 merged (T01, T03, T04, T07, T08, T11, T12, T13, T14, T15) · 5 accepted (T02, T05, T06, T09, T10) · 1 ready (T16) · updated 2026-12-06T21:33:46Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-06T12:11:25Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Dependency inventory (docs/security/deps-inventory.md) | coder | fast | merged e6d0041 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-06T12:22:51Z |
| T02 | Dependency security review: advisories reachability, supply-chain posture | security_whitehat | alt-frontier | accepted | 3/3 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T01 | 2026-12-06T12:25:15Z |
| T03 | Apply approved upgrades; audit clean or accepted in writing | coder | frontier | merged a8e951b | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T02 | 2026-12-06T12:47:06Z |
| T04 | Apply approved dependency policy; .pnpm-store out of repo; AGENTS.md section | coder | fast | merged d98605d | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T03 | 2026-12-06T12:57:38Z |
| T05 | QA regression after upgrades and policy | qa | fast | accepted | 3/3 | arkiv-agent_QA_claude-code_opus-5.5-low | T03, T04 | 2026-12-06T17:23:20Z |
| T06 | Security re-check of fixes and final audit | security_whitehat | alt-frontier | accepted | — | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T03, T04 | 2026-12-06T12:59:40Z |
| T07 | Decode map: selected-view explainer link (A41) | coder2 | fast | merged a04917a | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-06T12:38:06Z |
| T08 | Catalogue incremental refresh: profile, prototype behind a flag (A42) | coder2 | frontier | merged 5b1e00e | 5/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T07 | 2026-12-06T17:09:21Z |
| T09 | Rabdi history replay spike: bulk reads, paired replay (A42) | qa | fast | accepted | 4/4 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-06T12:43:55Z |
| T10 | Change-feed polling profile (A42) | coder | fast | accepted | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-06T12:33:42Z |
| T11 | Decode universe: more depth, not a flat plane (A43) | coder2 | fast | merged d2eac51 | 4/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T07 | 2026-12-06T17:00:54Z |
| T12 | Decode map colour key: Hide all toggle (A44) | coder | fast | merged 129217e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-06T12:51:18Z |
| T13 | Decode map: batch membership lines into one draw (A43 follow-up) | coder | frontier | merged ddb7b5c | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T11 | 2026-12-06T17:26:47Z |
| T14 | Catalogue full build: readBack index by project base; incremental on by default (A45) | coder2 | frontier | merged 6226c15 | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T08 | 2026-12-06T17:15:20Z |
| T15 | Live change feed: announce late decodes and catch-up spans (A45) | coder | frontier | merged 6f79289 | 5/5 | arkiv-agent_coder_claude-code_opus-5.5-med | T13 | 2026-12-06T17:46:03Z |
| T16 | Compressed API responses again (A46) | coder2 | frontier | claimed | 0/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T15 | 2026-12-06T21:34:02Z |

**Mission progress:** 43 tasks · 35 merged (T01, T02, T03, T04, T05, T08, T09, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T23, T24, T25, T26, T27, T31, T32, T33, T34, T35, T36, T37, T38, T39, T40, T41, T43) · 7 accepted (T06, T07, T10, T22, T28, T29, T30) · 1 in-progress (T42) · updated 2026-12-05T20:50:08Z
**Monitoring:** notify=unknown; mode=degraded: human-triggered · declared 2026-12-05T20:28:20Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Rabdi feasibility spike | coder | frontier | merged | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-04T16:54:26Z |
| T02 | Network switcher UX spec | ux_designer | fast | merged | 3/3 | arkiv-agent_ux_designer_claude-code_opus-5.5-med | T01, owner gate | 2026-12-04T17:02:06Z |
| T03 | Network layer in packages/core | coder | frontier | merged | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | T01, owner gate | 2026-12-04T17:10:31Z |
| T04 | Indexer and DB per network | coder | frontier | merged | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | T03, T08, T09 | 2026-12-04T20:31:35Z |
| T05 | App network switcher, docs | coder2 | frontier | merged | 5/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T02, T03 | 2026-12-05T00:55:16Z |
| T06 | QA: both networks, Tiramisu regression | qa | fast | accepted | 4/4 | arkiv-agent_QA_claude-code_opus-5.5-low | T05, T12 | 2026-12-05T11:01:38Z |
| T07 | Security review | security_whitehat | alt-frontier | accepted | 3/3 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T05 | 2026-12-05T00:58:07Z |
| T08 | Rabdi access key and rate-limit spike | qa | fast | merged | 5/5 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-04T17:15:23Z |
| T09 | Rabdi attribute decoding | coder2 | frontier | merged | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-04T17:21:18Z |
| T10 | Light theme design spec (switchable, dark default) | ux_designer | fast | accepted | 4/4 | arkiv-agent_ux_designer_claude-code_opus-5.5-med | — | 2026-12-04T17:22:31Z |
| T11 | Light theme build 1: tokens, persistence, palettes | coder | frontier | merged | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | T10 | 2026-12-04T20:40:29Z |
| T12 | Light theme build 2: theme control, 16 checks | coder2 | frontier | merged | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T05, T11 | 2026-12-05T08:17:57Z |
| T13 | Fix pre-existing decode e2e failure | coder | fast | merged | 2/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T00:58:50Z |
| T14 | Network scope hardening (T07 L1, I1) | coder | fast | merged | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T01:05:10Z |
| T15 | History badge: throughput and ETA | coder | fast | merged | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T10:49:07Z |
| T16 | Decode map search: find a cluster and zoom | coder2 | frontier | merged | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T11:04:23Z |
| T17 | Remove footer theme switcher | coder | fast | merged fa62963 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T13:27:13Z |
| T18 | Project picker: group by domain | coder2 | frontier | merged | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T16 | 2026-12-05T11:10:41Z |
| T19 | CLI network flags and hints (QA Q1, Q2, Q5, Q6) | coder | fast | merged | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T11:08:52Z |
| T20 | Switcher focus and 375 px menu (QA Q3, Q4) | coder | fast | merged | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T11:13:13Z |
| T21 | Rabdi Ask paging, 429, unreachable (QA Q7-Q9) | coder2 | fast | merged d07096a | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T13:28:16Z |
| T22 | Spike: Mumbai DevConn cohort on Rabdi | qa | fast | accepted | 3/3 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-05T11:12:09Z |
| T23 | Per-network event cohorts; ETHGlobal Mumbai on Rabdi | coder | fast | merged 8f85bcb | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | T22 | 2026-12-05T13:38:49Z |
| T24 | Finance domain heuristics: quotes, swaps, settlement | coder2 | fast | merged 36fa650 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T13:40:43Z |
| T25 | Finance domain label: "Finance" | coder2 | fast | merged 75b0461 | 2/2 | arkiv-agent_coder2_claude-code_opus-5.5-med | T24 | 2026-12-05T14:03:20Z |
| T26 | Loading feedback when switching tabs | coder | fast | merged c4f5e19 | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T15:48:40Z |
| T27 | Decode record summary in a side pane | coder2 | fast | merged 8b47ae7 | 5/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T15:44:54Z |
| T28 | Spike: Decode universe view performance | qa | frontier | accepted | 4/4 | arkiv-agent_QA_claude-code_opus-5.5-low | — | 2026-12-05T15:43:00Z |
| T29 | Spike: Project Name Inferred, inference rules | coder | frontier | accepted | 5/5 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T15:53:20Z |
| T30 | UX spec: showing Project Name Inferred | ux_designer | fast | accepted | 4/4 | arkiv-agent_ux_designer_claude-code_opus-5.5-med | — | 2026-12-05T15:46:03Z |
| T31 | Decode universe view speed-ups 1-3 | coder2 | fast | merged 3cdba2d | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T28 | 2026-12-05T19:07:06Z |
| T32 | Project Name Inferred B1: naming module | coder | fast | merged 7734ec2 | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-extra | — | 2026-12-05T16:00:29Z |
| T33 | Project Name Inferred B2: Catalogue and search | coder | fast | merged 055eaa3 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T32 | 2026-12-05T19:13:21Z |
| T34 | Project Name Inferred B3: Decode and Ask | coder2 | fast | merged cec4c1d | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T32, T31, T36 | 2026-12-05T19:32:45Z |
| T35 | Project Name Inferred B4: Insights and Financials | coder | fast | merged 2e27b1e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T33 | 2026-12-05T19:21:19Z |
| T36 | Decode picker: domain headers read as headings | coder2 | fast | merged a0fa2e6 | 2/2 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T19:14:44Z |
| T37 | Previously shown as (real label replaces inferred) | coder | fast | merged 24d340b | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T34, T35 | 2026-12-05T19:39:36Z |
| T38 | Inferred name when the project name isn't readable | coder2 | fast | merged 9c432d3 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-05T20:08:56Z |
| T39 | Resizable splitter: records table / record summary | coder | fast | merged 2559501 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-05T20:07:55Z |
| T40 | Click a project's name on the Decode map | coder2 | fast | merged 64cf1a6 | 4/4 | — | T38 | 2026-12-05T20:37:55Z |
| T41 | Decode picker: collapse all / expand all by domain | coder | fast | merged 730a22e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T39 | 2026-12-05T20:28:20Z |
| T42 | Universe map depth by write recency | coder2 | fast | in-progress | 0/5 | — | T40 | 2026-12-05T20:50:08Z |
| T43 | Map labels: weak guess, then truncated UUID (A40) | coder2 | fast | merged 2260507 | 3/3 | — | T40 | 2026-12-05T20:49:28Z |

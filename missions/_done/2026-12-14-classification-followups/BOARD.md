**Mission progress:** closed 2026-12-23T15:28:06Z · LIVE (Unclear Rabdi 13.9%, Tiramisu 16.4%, Sorbet 0; blind 53/60 right+acceptable; e2e green on all three networks)
**Monitoring:** notify=nudge; mode=event · declared 2026-12-14T17:23:09Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Classifier pattern fixes (T15 misses) | coder2 | frontier | merged 41dea71 (live) | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-23T15:18:36Z |
| T02 | Fresh blind check of T01 | qa | fast | merged f311cf0 | 2/2 | arkiv-agent_QA4_claude-code_opus-5.5-low | T01 | 2026-12-23T15:18:36Z |
| T03 | project-picker e2e on single-project networks (Sorbet) | coder | fast | merged c594f3b | 2/2 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-14T17:29:54Z |
| T04 | Full e2e triage on live: Rabdi 5 failures (ask x3, insights x2), Sorbet 25 | coder | fast | merged d5f8d42 | 2/2 | arkiv-agent_coder_claude-code_opus-5.5-med | T03 | 2026-12-14T17:41:07Z |
| T05 | Flaky e2e: map-labels on Rabdi (hover/click on a label) | coder | fast | merged 2d57a89 | 2/2 | arkiv-agent_coder_claude-code_opus-5.5-med | T04 | 2026-12-23T15:28:06Z |

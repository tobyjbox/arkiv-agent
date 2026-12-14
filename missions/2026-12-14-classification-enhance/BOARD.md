**Mission progress:** S0 done · S1, S2 merged · S3 (T05) ready · S5b security (T06) ready · updated 2026-12-14T14:09:47Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-14T13:38:41Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | S0 assessment and staged implementation plan | coder2 | frontier | done 35c766b | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-14T13:51:19Z |
| T02 | S1a: sanitised classification fixtures + assembleDecode-level tests | coder2 | frontier | merged 897a1bb | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T03 | S1b: offline classification benchmark harness + baseline metrics | coder | standard | merged f08f51e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T04 | S2: ProjectEvidence: tokeniser, categorical values, preview sampler, history summary | coder2 | frontier | merged f5674e9 | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T02, T03 | 2026-12-14T14:09:47Z |
| T05 | S3: classifyContext (rules, related, betting archetype, subcategories) wired into decode | coder2 | frontier | in-progress | 1/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T04 | 2026-12-14T14:14:37Z |
| T06 | S5b (early): security review of S2 evidence (preview scanner, term allow-list, history, fixtures) | security | alt-frontier | done (findings -> T05) | 2/2 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T04 | 2026-12-14T14:12:19Z |

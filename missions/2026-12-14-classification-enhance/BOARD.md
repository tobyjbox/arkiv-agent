**Mission progress:** OBJECTIVE: Unclear near zero (≤5%/network) · S1-S3 merged (not live) · S3b (T09 coder2) + S4 (T07 coder) ready · go-live after both · updated 2026-12-14T14:37:02Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-14T13:38:41Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | S0 assessment and staged implementation plan | coder2 | frontier | done 35c766b | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-14T13:51:19Z |
| T02 | S1a: sanitised classification fixtures + assembleDecode-level tests | coder2 | frontier | merged 897a1bb | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T03 | S1b: offline classification benchmark harness + baseline metrics | coder | standard | merged f08f51e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T04 | S2: ProjectEvidence: tokeniser, categorical values, preview sampler, history summary | coder2 | frontier | merged f5674e9 | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T02, T03 | 2026-12-14T14:09:47Z |
| T05 | S3: classifyContext (rules, related, betting archetype, subcategories) wired into decode | coder2 | frontier | merged 6b26790 (live with S4) | 5/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T04 | 2026-12-14T14:36:26Z |
| T06 | S5b (early): security review of S2 evidence (preview scanner, term allow-list, history, fixtures) | security | alt-frontier | done (findings -> T05) | 2/2 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T04 | 2026-12-14T14:12:19Z |
| T07 | S4: evidence panel, strength word, alternatives, old-aggregate fallback, copy | coder | standard | accepted 7484bd5 (merge held: owner OK at go-live with T09) | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T05 | 2026-12-14T14:47:52Z |
| T08 | S4 QA: UI pass on Rabdi, Tiramisu, Sorbet with stage-2 results | qa | fast | draft | 0/2 | arkiv-agent_QA_claude-code_opus-5.5-low | T07, T09 | 2026-12-14T14:36:26Z |
| T09 | S3b: drive Unclear to near zero (≤5% per network) with weak-but-evidenced results | coder2 | frontier | review 48a6269 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T05 | 2026-12-14T15:25:54Z |

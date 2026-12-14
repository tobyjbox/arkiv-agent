**Mission progress:** LIVE 2 since 2026-12-14T17:16:37Z (Unclear Rabdi 13.9%, Tiramisu 16.0%, Sorbet 0; blind 80%) · T16 e2e test fix (coder) · then close · updated 2026-12-14T17:16:37Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-14T13:38:41Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | S0 assessment and staged implementation plan | coder2 | frontier | done 35c766b | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-14T13:51:19Z |
| T02 | S1a: sanitised classification fixtures + assembleDecode-level tests | coder2 | frontier | merged 897a1bb | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T03 | S1b: offline classification benchmark harness + baseline metrics | coder | standard | merged f08f51e | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-14T14:00:03Z |
| T04 | S2: ProjectEvidence: tokeniser, categorical values, preview sampler, history summary | coder2 | frontier | merged f5674e9 | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T02, T03 | 2026-12-14T14:09:47Z |
| T05 | S3: classifyContext (rules, related, betting archetype, subcategories) wired into decode | coder2 | frontier | merged 6b26790 (live) | 5/5 | arkiv-agent_coder2_claude-code_opus-5.5-med | T04 | 2026-12-14T14:36:26Z |
| T06 | S5b (early): security review of S2 evidence (preview scanner, term allow-list, history, fixtures) | security | alt-frontier | done (findings -> T05) | 2/2 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T04 | 2026-12-14T14:12:19Z |
| T07 | S4: evidence panel, strength word, alternatives, old-aggregate fallback, copy | coder | standard | merged 38a1c30 (live) | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T05 | 2026-12-14T15:54:43Z |
| T08 | S4 QA: UI pass on Rabdi, Tiramisu, Sorbet with stage-2 results | qa | fast | done (PASS, e2e 79/79) | 2/2 | arkiv-agent_QA_claude-code_opus-5.5-low | T07, T09 | 2026-12-14T16:05:51Z |
| T09 | S3b: drive Unclear to near zero (≤5% per network) with weak-but-evidenced results | coder2 | frontier | merged 007e571 (live) | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T05 | 2026-12-14T15:54:43Z |
| T10 | QA fixes: strength word for baseline-only results (F08-1, no % anywhere); By domain sort/copy (F08-2) | coder | fast | merged d1c1a16 (live) | 2/2 | arkiv-agent_coder_claude-code_opus-5.5-med | T08 | 2026-12-14T17:16:37Z |
| T11 | S5a: final benchmark write-up, scoring model doc, Sorbet registry->files regression, unresolved cases | coder2 | frontier | merged 6e3371b (live) | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T09 | 2026-12-14T17:16:37Z |
| T12 | S5 independent judging: blind re-judge of a fresh sample (not coder2) | qa | fast | done (31/60 right+acceptable) | 2/2 | arkiv-agent_QA2_claude-code_opus-5.5-low | T09 | 2026-12-14T16:14:22Z |
| T13 | S5b final security review of S3/S3b/S4 (evidence v3, payload values, UI display) | security | alt-frontier | done (no vuln; S13-L1 -> T11) | 2/2 | arkiv-agent_security-whitehat_claude-code_opus-5.5-low | T09 | 2026-12-14T16:08:10Z |
| T14 | Fix T12 error patterns: corroborated files, missed purpose words, hackathon vs game | coder2 | frontier | merged 6e3371b (live) | 3/3 | arkiv-agent_coder2_claude-code_opus-5.5-med | T11, T12 | 2026-12-14T17:16:37Z |
| T15 | Fresh blind check after T14 (new judge, new sample) | qa | fast | done (80% right+acceptable) | 2/2 | arkiv-agent_QA3_claude-code_opus-5.5-low | T14 | 2026-12-14T17:08:13Z |
| T16 | e2e purpose-explain: measure text includes the sr-only comma (test defect from T10) | coder | fast | claimed | 0/1 | arkiv-agent_coder_claude-code_opus-5.5-med | T10 | 2026-12-14T17:16:50Z |

# T04: S2: ProjectEvidence (tokeniser, categorical values, preview sampler, history summary)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T02, T03 (merged)
- **Workspace:** branch feat/classification-evidence, worktree ~/dev/worktrees/arkiv-agent-classification-evidence (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.1 (pipeline), §4.4 (tokeniser), §4.5 (sampling bounds), §4.8 (caching), §4.9 (privacy), §5 S2 (T-S2a); PLAN.md Amendments (owner decisions; history refresh 15 min).
- S1 fixtures: packages/decode/test/fixtures/classification/ (loader gives current + history inputs). Harness: pnpm bench:classify (register an evidence-only probe if useful).

## Milestones
- [ ] Pure `ProjectEvidence` builder in packages/decode: sorted, deduplicated { term, source, dataset, weight class }; sources name/field/value/payload-key/payload-column/related/historical; stage-2 tokeniser (§4.4, emits only [a-z]{2,24})
- [ ] Inputs gathered once per aggregate run: categorical values and secondary discriminators via SQL aggregates (str attrs, ≤64 distinct per dataset), bounded deterministic preview sample with tolerant key scanner (skip hex, sealed, invalid UTF-8; no invented fields), history summary with its own per-network cache (15 min or expired watermark). Read helper(s) in packages/db only as needed. Not yet used for classification: classifyPurpose output unchanged
- [ ] Tests on the S1 fixtures: Canton evidence includes quotecheck/execution values and edge/bps/min pool keys; truncated, malformed, binary, encrypted, shuffled-row cases; bounds enforced; evidence identical under row shuffle. Added aggregate time measured on a Rabdi snapshot via the harness

## Acceptance criteria
- [ ] No change to stored purposes or UI (baseline untouched); gate green (unit, typecheck, build)
- [ ] Added aggregate time on Rabdi recorded in the handoff (budget for all of S2+S3: ≤1.5 s per run)
- [ ] Indexes and data/ read-only during development; running services untouched; no RPC in aggregation
- [ ] Displayed/stored terms carry no values beyond the §4.9 allow-list (no addresses, hashes, numbers, free text)
- [ ] No new dependencies (never axe-core); no session IDs, emails or home paths; Arkiv friction logged if any

## Progress log

## Handoff

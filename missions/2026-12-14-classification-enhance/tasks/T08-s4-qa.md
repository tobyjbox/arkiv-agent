# T08: S4 QA: classification UI pass

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T07
- **Workspace:** branch test/classification-qa, worktree ~/dev/worktrees/arkiv-agent-classification-qa (created by the orchestrator from main); push this branch only. Test against the LIVE stack on :3101 (E2E_REUSE_SERVER=1); no preview needed

## Inputs
- T07 handoff; ASSESSMENT §4.7; PLAN Amendments; bench/context.md (reference cases and weak results).

## Milestones
- [ ] On a preview of T07's candidate with S3 aggregates (scratch copies): Rabdi, Tiramisu, Sorbet at 1024 px and wider plus 375 px: project panel (strength word, no %, evidence by source, historical labelled, alternatives), By domain incl. Betting and Unclear + Total, catalogue domain filter incl. Betting, old-aggregate fallback
- [ ] Reference cases visible as expected (market-data venue project, commodity auctions, trading calls, betting, receipts); keyboard and screen-reader text; report defects with repro

## Acceptance criteria
- [ ] Full e2e against the preview; pass counts in Handoff; never run playwright install; no new deps; data/ and :3101 untouched

## Progress log

## Handoff

# T13: Decode fixes from QA T04 (U1, U5, U7)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T06, T07 (merged)
- **Workspace:** branch feat/sorbet-decode-fixes, worktree ~/dev/worktrees/arkiv-agent-sorbet-decode-fixes (created by the orchestrator from main 141b8e1); push this branch only

## Inputs
- QA verdict: `missions/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff (Fails table and Other findings); checklist `docs/sorbet-acceptance.md`; `design/11-sorbet-summary.md` §5.3.
- File ownership: you own packages/decode, components/decode and app/api/decode. T14 (coder, in parallel) owns catalogue rows and the dataset page.

## Milestones
- [ ] U1: Decode map applies the catalogue's default hide rule (load generators such as `arkiv-chain-indexer-baseload` hidden by default; same toggle semantics), so map and catalogue agree (1 project, 5 datasets on Sorbet)
- [ ] U5: seeded record summary: payload fetched on demand (loading, timeout, Retry); "Never expires" instead of max u64 (and no float rounding of block numbers anywhere); fee line "No fee: seeded at genesis", no explorer reference when there is no transaction
- [ ] U7: broken links / across wallets on seeded data say on screen that links can't be checked for seeded data, never "~0"; sample bug: sourcefile sample listed a `kind: code` record (0xbae4…2d21), draw samples from the right dataset
- [ ] Should: no sideways scroll at 1024 px once a record summary is open; U3 purpose for Sourcify from `projectid`/`kind` if cheap; tests for each fix

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [ ] Never run `playwright install`

## Progress log

## Handoff


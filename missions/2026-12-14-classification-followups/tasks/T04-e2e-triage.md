# T04: full e2e triage on live :3101 (Rabdi, Sorbet)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T03 (merged c594f3b)
- **Workspace:** branch test/e2e-network-triage, worktree ~/dev/worktrees/arkiv-agent-e2e-triage (from main); push this branch only. Never pnpm install in the worktree

## Inputs
- T03 Handoff: full suite on live :3101: tiramisu 79/79; rabdi 74 passed / 5 failed (ask x3, insights x2 activity-chart label overlap); sorbet 49 passed / 5 skipped / 25 failed (ask 7, catalogue 4, insights 3, colour-key 2, financials 2, network 2, price-chart 2, decode 1, member-lines 1, record-summary 1).

## Milestones
- [ ] Classify each failure: test assumption (single project / live data shape), real app bug, or environment (e.g. Ask without API key). Check whether each predates the classification work (git stash-free: run the spec on a :3102 preview of an older main commit with scratch index copies if needed)
- [ ] Fix test assumptions (skip with a reason only where the feature truly doesn't apply); report real app bugs with repro as findings (don't fix app code in this task); full suite pass/skip counts per network in Handoff

## Acceptance criteria
- [ ] No weakening on Tiramisu (still 79/79); gate green; data/, :3101 and indexers untouched; never playwright install; no new deps

## Progress log

## Handoff

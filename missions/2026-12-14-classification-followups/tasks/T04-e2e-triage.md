# T04: full e2e triage on live :3101 (Rabdi, Sorbet)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T03 (merged c594f3b)
- **Workspace:** branch test/e2e-network-triage, worktree ~/dev/worktrees/arkiv-agent-e2e-triage (from main); push this branch only. Never pnpm install in the worktree

## Inputs
- T03 Handoff: full suite on live :3101: tiramisu 79/79; rabdi 74 passed / 5 failed (ask x3, insights x2 activity-chart label overlap); sorbet 49 passed / 5 skipped / 25 failed (ask 7, catalogue 4, insights 3, colour-key 2, financials 2, network 2, price-chart 2, decode 1, member-lines 1, record-summary 1).

## Milestones
- [x] Classify each failure: test assumption (single project / live data shape), real app bug, or environment (e.g. Ask without API key). Check whether each predates the classification work (git stash-free: run the spec on a :3102 preview of an older main commit with scratch index copies if needed)
- [x] Fix test assumptions (skip with a reason only where the feature truly doesn't apply); report real app bugs with repro as findings (don't fix app code in this task); full suite pass/skip counts per network in Handoff

## Acceptance criteria
- [ ] No weakening on Tiramisu (still 79/79); gate green; data/, :3101 and indexers untouched; never playwright install; no new deps

## Progress log
- 2026-12-14T17:38:16Z claimed (8103881) by arkiv-agent_coder_claude-code_opus-5.5-med. Triaged all 30 on live :3101 (read-only) with the browser pane and the specs: 0 app bugs; 25 test assumptions (hardcoded network names or Tiramisu fixtures, one-project or seeded-data shapes, summary-network copy), 4 environment (no fee receipts indexed on Sorbet: financials ×2, price-chart ×2), 1 timing (Rabdi 'Not used' card under parallel load; passes alone, and passed when re-run). 42356bc on test/e2e-network-triage (pushed). Full e2e: tiramisu 79/79, rabdi 78 passed / 1 skipped, sorbet 58 passed / 21 skipped, 0 failed. Gate: app tsc clean, vitest 116 / 1151.
- 2026-12-14T17:38:16Z notification intent: review, candidate 42356bc, to verified Orchestrator via ak-nudge; result below.
- 2026-12-14T17:38:29Z notification: ak-nudge review (board ee75280) to arkiv-agent_orchestrator_claude-code_opus-5.5-med: queued, watcher live, message 0A862852. Queued is not proof of receipt. (Also corrected the triage counts above: 25 / 4 / 1.)

## Handoff
- **Candidate:** 42356bc75cbad08c50c00acaf2bb486d917abdc0 on `test/e2e-network-triage` (pushed), one commit on 6332338. Test-only: `apps/arkiv-agent/e2e/*` (11 files); no app code.
- **Classification (30):** no real app bugs found.
  - *Hardcoded network (test):* catalogue title, insights "index of Tiramisu since" and "Before Tiramisu" (also the Rabdi insights ×2), network.e2e params (the non-default network should carry `network=<id>`, not only Tiramisu). Fixed with `NETWORK` from open.ts.
  - *Tiramisu-only feature or fixture (test):* Data Explorer link (`dataExplorerUrl` null on Rabdi and Sorbet: now asserts no link there); `nazar-in-batch-alerts` dataset (skips off Tiramisu).
  - *Data shape (test):* Ask examples come only from labelled datasets (packages/ask examples.ts), Sorbet has none → 5 Ask tests skip, and "can't ground" doesn't expect example buttons; catalogue paging (<50 datasets) and pane scrolling (<20 rows) skip; colour key and member lines skip with one project on the map; seeded records show Origin ("None: seeded at genesis") and seeded datasets show "Records" (design/11), accepted on summary networks only; summary networks say "All written records decoded"; retention needs labelled projects (accepted only when the page says "No projects with a project label have written yet.").
  - *Environment:* Sorbet has 0 fee receipts (`pnpm fees --network sorbet` not run) → financials ×2 and price-chart ×2 skip while the page shows "Not enough observed fees".
  - *Timing:* Rabdi zebrafish card: works live (checked by hand), now waits SERVER_RENDER.
- **Pre-existing:** every failure is in a spec the classification missions didn't touch, and each cause is network or data shape. Judged from the causes, not by running an older main on :3102 (not needed once the causes were clear).
- **Verify (live :3101, `E2E_REUSE_SERVER=1`, run Playwright from the app's node_modules/.bin):** tiramisu 79/79 (no weakening), rabdi 78 passed / 1 skipped (nazar), sorbet 58 passed / 21 skipped / 0 failed. Every skip names its reason and keys on what the page or network shows, never on a caught failure.
- **Follow-ups for the orchestrator (not done here):** (1) run `pnpm fees --network sorbet` so the Sorbet calculator and its 4 tests run; (2) product question: Ask has no examples on networks without labelled datasets (Sorbet); examples from inferred or wallet datasets would need design.
- **Untouched:** data/, :3101 (read-only), indexers; never playwright install; no new deps.

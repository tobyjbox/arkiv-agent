# T03: project-picker e2e on single-project networks

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch test/picker-single-project, worktree ~/dev/worktrees/arkiv-agent-picker-e2e (from main); push this branch only. Never pnpm install in the worktree

## Milestones
- [x] The 6 project-picker e2e that assume >1 domain group and writer groups: skip with a clear reason or adapt when the network has one project (Sorbet); no weakening on Rabdi/Tiramisu
- [x] Full e2e against live :3101 (E2E_REUSE_SERVER=1) on rabdi, tiramisu and sorbet: pass counts in Handoff

## Acceptance criteria
- [ ] Test-only; gate green; data/, :3101 and indexers untouched; never playwright install; no new deps

## Progress log
- 2026-12-14T17:28:57Z claimed (2617ea0) by arkiv-agent_coder_claude-code_opus-5.5-med. Baseline on live :3101: picker on sorbet 1 passed / 6 failed.
- 2026-12-14T17:28:57Z 6384986 on test/picker-single-project (pushed). Full e2e on live :3101 (read-only): sorbet 49 passed / 5 skipped / 25 failed (picker 4 passed, 3 skipped; all 25 failures in other specs), rabdi 74 passed / 5 failed (picker 7/7; failures in ask, insights), tiramisu 79/79. Gate: app tsc clean, vitest 116 files / 1151 tests.
- 2026-12-14T17:28:57Z notification intent: review, candidate 6384986, to verified Orchestrator via ak-nudge; result below.
- 2026-12-14T17:29:06Z notification: ak-nudge review (board 391e69b) to arkiv-agent_orchestrator_claude-code_opus-5.5-med: queued, watcher live, message 5F8E9852. Queued is not proof of receipt.

## Handoff
- **Candidate:** 638498647e178223d9b444747016cb95ee7b1373 on `test/picker-single-project` (pushed), one commit on 739bd2a. Test-only: `apps/arkiv-agent/e2e/project-picker.e2e.ts`.
- **What changed:** `projectTotal` reads By domain's Total row. With one project: "By writer expands…" and both "A32" layout tests skip with the reason "one project on this network…"; "By domain groups…" expects exactly one group (otherwise still >1); the fold test checks the second heading only when there is one; the 375 px test waits for `/api/decode/writers` instead of a writer group. The condition is the network's project total, not a caught failure, so on Rabdi and Tiramisu every check runs unchanged.
- **Verify (live :3101, `E2E_REUSE_SERVER=1`, run Playwright from the app's node_modules/.bin):** project-picker: sorbet 4 passed / 3 skipped, rabdi 7/7, tiramisu 7/7. Full suite: tiramisu 79/79; rabdi 74 passed / 5 failed (ask ×3, insights ×2 activity-chart label overlap); sorbet 49 passed / 5 skipped / 25 failed (ask 7, catalogue 4, insights 3, colour-key 2, financials 2, network 2, price-chart 2, decode 1, member-lines 1, record-summary 1).
- **Deviations / out of scope:** the 30 non-picker failures are in specs this task doesn't touch (same single-project or live-data assumptions on Sorbet; ask/insights on Rabdi). Not fixed here; orchestrator to decide whether they get their own task. Not checked against an earlier main run, so pre-existing vs. live-data drift is not established for the Rabdi five.
- **Untouched:** data/, :3101 (read-only e2e only), indexers; never playwright install; no new deps.

# T05: flaky map-labels e2e on Rabdi

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T04 (merged d5f8d42)
- **Workspace:** branch test/map-labels-flake, worktree ~/dev/worktrees/arkiv-agent-map-labels (from main); push this branch only. Never pnpm install in the worktree

## Finding (orchestrator, live :3101, 2026-12-23T15:18:36Z)
`e2e/map-labels.e2e.ts:50` on Rabdi: 2 of 6 failed with one worker, 1 of 5 with two workers, 1 in the full suite. Tiramisu 6/6. Two failure shapes:
- after the click, "Back to the full map" never shows (the click missed)
- the tooltip is empty when "Key 0x..." is asserted (the tooltip went away after it was read)
No map or page code changed in the go-live that surfaced it (packages/decode only). Hypothesis, not verified: the label or the map is still moving between reading the pixels, hovering and clicking (Rabdi runs light theme, pane at bottom).

## Milestones
- [x] Find the cause. If a user could hit it too (a click on a visible label does nothing on a settled map), report it as an app finding with repro and don't fix app code here
- [x] Otherwise fix the test (e.g. wait until the map has settled; re-hover and retry inside the poll) without dropping any assertion. Rabdi --repeat-each=15 --workers=1 all pass, Tiramisu --repeat-each=6 all pass

## Acceptance criteria
- [ ] Test-only; gate green; data/, :3101 and indexers untouched; no new deps; no raised retry count to hide failures

## Progress log
- 2026-12-23T15:25:52Z claimed; repro on Rabdi 4 of 8 failed (both shapes). Sampled the marked label every ~0.4 s: drifts 1-3 px to 8 s (layout), jumps ~25 px 8.6-10.3 s (camera reframe on engine stop, 1.6 s), still from 10.3 s. Not an app bug: a label on a settled map works.
- 2026-12-23T15:25:52Z fix 874dd2a: waitForStillLabel (3 identical label-pixel reads in a row) before the hover/click poll. Rabdi --repeat-each=15 --workers=1 15/15, Tiramisu --repeat-each=6 6/6; vitest 1159/1159; tsc ok.
- 2026-12-23T15:25:52Z notification intent: T05 review, candidate 874dd2a, route ak-nudge to the mission orchestrator.

## Handoff
- **Cause:** the test read label pixels while the map was still moving. With reduced motion (test config) there is no auto-rotate, but the force layout runs up to 9 s (`cooldownTime(9000)`), then `frame()` moves the camera over 1.6 s on engine stop (`components/decode/graph-3d.tsx`). Hover and click landed where the label had been: empty tooltip or missed click. Rabdi hits it because its sampling window overlaps the reframe; on a settled map, hover and click work, so no app finding.
- **Change (test only):** `apps/arkiv-agent/e2e/map-labels.e2e.ts` adds `waitForStillLabel`: poll the marked label's pixels every 300 ms until three reads in a row are identical (25 s cap), then run the unchanged hover/click poll. No assertion dropped, no retries raised, no app code, data/, :3101 or indexers touched, no deps.
- **Branch:** test/map-labels-flake, candidate 874dd2a7d0f3e402eec627629019a07416bbc2e7.
- **Verify:** in the worktree, `E2E_NETWORK=rabdi E2E_REUSE_SERVER=1 PORT=3101 apps/arkiv-agent/node_modules/.bin/playwright test e2e/map-labels.e2e.ts --repeat-each=15 --workers=1` (15/15, 3.4 min), and tiramisu --repeat-each=6 (6/6). Unit gate: vitest 117 files / 1159 tests; tsc -p apps/arkiv-agent clean.
- **Deviations / limits:** the test now waits about 10 s for the map to settle (still under its 60 s timeout). I didn't re-run with --workers=2 or the full suite. I didn't add a re-hover retry inside the poll: once the map is still, it wasn't needed.

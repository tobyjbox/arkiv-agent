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
- [ ] Find the cause. If a user could hit it too (a click on a visible label does nothing on a settled map), report it as an app finding with repro and don't fix app code here
- [ ] Otherwise fix the test (e.g. wait until the map has settled; re-hover and retry inside the poll) without dropping any assertion. Rabdi --repeat-each=15 --workers=1 all pass, Tiramisu --repeat-each=6 all pass

## Acceptance criteria
- [ ] Test-only; gate green; data/, :3101 and indexers untouched; no new deps; no raised retry count to hide failures

## Progress log

## Handoff

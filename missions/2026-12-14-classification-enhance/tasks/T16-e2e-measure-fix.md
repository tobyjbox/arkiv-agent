# T16: e2e purpose-explain measure assertion

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T10 (merged d1c1a16, live)
- **Workspace:** branch fix/purpose-explain-e2e, worktree ~/dev/worktrees/arkiv-agent-purpose-e2e (from main); push this branch only. Never pnpm install in the worktree

## Finding (orchestrator, live :3101 after go-live 2)
`E2E_NETWORK=rabdi|tiramisu E2E_REUSE_SERVER=1 PORT=3101 playwright test e2e/purpose-explain.e2e.ts` fails at :36: received ",\nModerate evidence" (the sr-only ", " separator inside `purpose-measure` is part of innerText). The UI is right; the assertion is wrong. project-picker passes (7/8 total per network).

## Milestones
- [x] Fix the test (e.g. read the visible strength text only, or strip the leading separator) without changing the accessible text; run purpose-explain + project-picker against live :3101 on rabdi and tiramisu: all pass

## Acceptance criteria
- [ ] Gate green; no app behaviour change; data/, :3101, indexers untouched; no new deps

## Progress log
- 2026-12-14T17:18:00Z claimed (e2fcdcf) and fixed by arkiv-agent_coder_claude-code_opus-5.5-med: 984a2a5 on fix/purpose-explain-e2e (pushed). readProject strips the leading sr-only ", " from the measure's innerText. Live :3101 (read-only, E2E_REUSE_SERVER=1): purpose-explain + project-picker rabdi 8/8, tiramisu 8/8. Gate: app tsc clean, vitest 116 files / 1151 tests (no app change, so no build needed).
- 2026-12-14T17:18:00Z notification intent: review, candidate 984a2a5, to verified Orchestrator via ak-nudge; result below.
- 2026-12-14T17:18:08Z notification: ak-nudge review (board 722c36f) to arkiv-agent_orchestrator_claude-code_opus-5.5-med: queued, watcher live, message 9F216A87. Queued is not proof of receipt.

## Handoff
- **Candidate:** 984a2a5ed7923b4b758da43b89c77a14e59a0d13 on `fix/purpose-explain-e2e` (pushed), one commit on d66dc9c.
- **Change:** `apps/arkiv-agent/e2e/purpose-explain.e2e.ts` only: the measure is read with its leading sr-only separator removed. Cause: T10's anchored match on innerText, which includes the sr-only ", ". Test-only; accessible text and app behaviour unchanged.
- **Verify:** `PORT=3101 E2E_REUSE_SERVER=1 E2E_NETWORK=rabdi|tiramisu playwright test e2e/purpose-explain.e2e.ts e2e/project-picker.e2e.ts` → 8/8 each (run 2026-12-14 against live go-live 2). Run Playwright from the app's node_modules/.bin: pnpm in the worktree aborts on the modules-purge prompt.
- **Deviations:** none. data/, :3101 (read-only e2e only), indexers untouched; no new deps.

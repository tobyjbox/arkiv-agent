# T16: e2e purpose-explain measure assertion

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T10 (merged d1c1a16, live)
- **Workspace:** branch fix/purpose-explain-e2e, worktree ~/dev/worktrees/arkiv-agent-purpose-e2e (from main); push this branch only. Never pnpm install in the worktree

## Finding (orchestrator, live :3101 after go-live 2)
`E2E_NETWORK=rabdi|tiramisu E2E_REUSE_SERVER=1 PORT=3101 playwright test e2e/purpose-explain.e2e.ts` fails at :36: received ",\nModerate evidence" (the sr-only ", " separator inside `purpose-measure` is part of innerText). The UI is right; the assertion is wrong. project-picker passes (7/8 total per network).

## Milestones
- [ ] Fix the test (e.g. read the visible strength text only, or strip the leading separator) without changing the accessible text; run purpose-explain + project-picker against live :3101 on rabdi and tiramisu: all pass

## Acceptance criteria
- [ ] Gate green; no app behaviour change; data/, :3101, indexers untouched; no new deps

## Progress log

## Handoff

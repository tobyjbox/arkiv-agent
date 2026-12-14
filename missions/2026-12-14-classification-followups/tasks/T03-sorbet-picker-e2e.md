# T03: project-picker e2e on single-project networks

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch test/picker-single-project, worktree ~/dev/worktrees/arkiv-agent-picker-e2e (from main); push this branch only. Never pnpm install in the worktree

## Milestones
- [ ] The 6 project-picker e2e that assume >1 domain group and writer groups: skip with a clear reason or adapt when the network has one project (Sorbet); no weakening on Rabdi/Tiramisu
- [ ] Full e2e against live :3101 (E2E_REUSE_SERVER=1) on rabdi, tiramisu and sorbet: pass counts in Handoff

## Acceptance criteria
- [ ] Test-only; gate green; data/, :3101 and indexers untouched; never playwright install; no new deps

## Progress log

## Handoff

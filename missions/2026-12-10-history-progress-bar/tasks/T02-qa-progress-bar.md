# T02 — QA: progress bar on the live local build

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** read-only against main after T01 merges; findings as notes here

## Inputs
- T01 handoff. Live local build on :3101 (orchestrator restarts it on the merged build); Rabdi replay in progress, so "loading" is observable on Rabdi.

## Milestones
- [ ] Loading state: bar present, matches the label percent; dark and light; desktop and 375 px; reduced motion
- [ ] Complete state: bar absent (a network whose history is complete), offline: absent
- [ ] No header layout shift; verdict with screenshots (outside the repo)

## Acceptance criteria
- [ ] No new dependencies; never `playwright install`; don't stop the :3101 stack
- [ ] No session IDs, emails or home paths in files or commits

## Progress log

## Handoff

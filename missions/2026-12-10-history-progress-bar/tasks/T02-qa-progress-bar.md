# T02 — QA: progress bar on the live local build

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** read-only against main after T01 merges; findings as notes here

## Inputs
- T01 handoff (merged b8c040e). Live local build on :3101 now runs merged main (rebuilt 2026-12-10T12:02:45Z); Rabdi replay in progress (~28%), so "loading" is observable on Rabdi; Tiramisu history is complete, so "complete" is observable there. Coder2 notes reduced motion could not be emulated in the browser pane.

## Milestones
- [ ] Loading state: bar present, matches the label percent; dark and light; desktop and 375 px; reduced motion
- [ ] Complete state: bar absent (a network whose history is complete), offline: absent
- [ ] No header layout shift; verdict with screenshots (outside the repo)

## Acceptance criteria
- [ ] No new dependencies; never `playwright install`; don't stop the :3101 stack
- [ ] No session IDs, emails or home paths in files or commits

## Progress log

## Handoff

# T06 — Security re-check

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T03, T04
- **Workspace:** read-only review of main after both merge

## Milestones
- [ ] Each T02 finding verified fixed or accepted as decided at the gate
- [ ] Final `pnpm audit` and lockfile diff: no package, install script or registry source beyond what was approved

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

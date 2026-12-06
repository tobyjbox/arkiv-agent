# T04 — Apply approved dependency policy

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T02 and the owner gate
- **Workspace:** branch to be named at dispatch

## Milestones
- [ ] pnpm-workspace.yaml settings and pinning rule as approved
- [ ] `.pnpm-store/` moved out of the repo or ignored, and excluded from vitest discovery
- [ ] An audit script (e.g. `pnpm deps:audit`) and a Dependencies section in AGENTS.md and README

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

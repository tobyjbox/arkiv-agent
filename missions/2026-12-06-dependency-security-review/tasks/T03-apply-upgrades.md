# T03 — Apply approved upgrades

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T02 and the owner gate (scope comes from the gate decision, recorded as a PLAN amendment)
- **Workspace:** branch to be named at dispatch

## Milestones
- [ ] Upgrades and overrides exactly as approved at the gate; lockfile regenerated
- [ ] `pnpm audit` clean, or each remaining advisory accepted in writing in docs/security/deps-inventory.md with its reachability reason
- [ ] Gate green (unit, typecheck, build) and e2e no worse than main

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

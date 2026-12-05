# T25 — Rename the finance domain label to "Finance" (A26)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T24 (merged)
- **Workspace:** branch fix/finance-label, worktree ~/dev/worktrees/arkiv-agent-finance-label (from main; never push)

## Inputs
- Owner (A26): the finance domain's label is "Finance" (not "Finance and lending", not "Finance and trading")
- Code: `ARCHETYPES.finance.label` in packages/decode/src/purpose.ts:12; the id `finance` stays

## Milestones
- [ ] Change the label; check the decode UI (project panel, group-by-domain, 3D map legend) shows "Finance"
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] A unit test asserts `archetypeLabel("finance")` is "Finance"
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

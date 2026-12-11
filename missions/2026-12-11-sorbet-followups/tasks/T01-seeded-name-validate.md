# T01: L2: validate seeded discriminator name

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch fix/seeded-name-validate, worktree ~/dev/worktrees/arkiv-agent-seeded-name-validate (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T01 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T07-sorbet-security.md` ## Handoff.

## Milestones
- [ ] Name validated against the attribute-name grammar, value handled safely, live list skipped on mismatch (with on-screen note)
- [ ] Tests (valid, crafted name, crafted value)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log

## Handoff


# T02: I1: redact Ask raw error; RPC URL note

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch fix/ask-error-redact, worktree ~/dev/worktrees/arkiv-agent-ask-error-redact (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T02 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T07-sorbet-security.md` ## Handoff.

## Milestones
- [ ] `redactKeys` on the raw error line in packages/ask/src/run.ts; docs note: `ARKIV_*_RPC_URL` overrides must not embed credentials
- [ ] Tests; stop your old :3102 preview process

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-11T10:28:24Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-ask-error-redact

## Handoff


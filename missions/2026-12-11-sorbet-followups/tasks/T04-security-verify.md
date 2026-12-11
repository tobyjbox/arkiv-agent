# T04: Security verify L2 + I1

- **Persona:** security (security-whitehat)
- **Model tier:** alt-frontier
- **Depends on:** T01, T02
- **Workspace:** read-only on main after T01 and T02 merge; findings in this file, committed on branch sec/followups (worktree ~/dev/worktrees/arkiv-agent-sec-followups, created at release)

## Milestones
- [ ] L2 fix holds (crafted names/values cannot change the node query), I1 fix holds (no key or RPC credential in Ask errors)
- [ ] Handoff: confirm or findings

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log

## Handoff


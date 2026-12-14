# T10: QA fixes F08-1 and F08-2

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T08
- **Workspace:** branch fix/classification-qa-fixes, worktree ~/dev/worktrees/arkiv-agent-classification-qa-fixes (from main); push this branch only. Don't run pnpm install in the worktree.

## Inputs
- T08 Handoff (F08-1, F08-2); PLAN Amendments (owner: strength word, no percentage).

## Milestones
- [ ] F08-1: no percentage anywhere in the purpose section. Baseline-only results (stage 2 gave no result) also show a strength word, derived deterministically from the baseline vote (document the mapping), plus "Words in its names". Unit + e2e updated
- [ ] F08-2: By domain intro copy matches the sort ("most live records first"), or sort by project count if that reads better; pick one and say why. Unit/e2e updated

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and touched e2e pass against a :3102 preview (scratch copies) or :3101 after merge; no new deps; data/, :3101 and indexers untouched; no session IDs, emails, home paths

## Progress log

## Handoff

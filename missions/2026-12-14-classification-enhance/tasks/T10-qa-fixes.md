# T10: QA fixes F08-1 and F08-2

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T08
- **Workspace:** branch fix/classification-qa-fixes, worktree ~/dev/worktrees/arkiv-agent-classification-qa-fixes (from main); push this branch only. Don't run pnpm install in the worktree.

## Inputs
- T08 Handoff (F08-1, F08-2); PLAN Amendments (owner: strength word, no percentage).

## Milestones
- [x] F08-1: no percentage anywhere in the purpose section. Baseline-only results (stage 2 gave no result) also show a strength word, derived deterministically from the baseline vote (document the mapping), plus "Words in its names". Unit + e2e updated
- [x] F08-2: By domain intro copy matches the sort ("most live records first"), or sort by project count if that reads better; pick one and say why. Unit/e2e updated

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and touched e2e pass against a :3102 preview (scratch copies) or :3101 after merge; no new deps; data/, :3101 and indexers untouched; no session IDs, emails, home paths

## Progress log
- 2026-12-14T16:08:36Z claimed and started by arkiv-agent_coder_claude-code_opus-5.5-med (board a3b5d27).
- 2026-12-14T16:08:36Z dc00bc7 on fix/classification-qa-fixes (pushed). F08-1: lib/purpose-view.ts baselineStrength: names alone are never strong; moderate when no runner-up or top share >= 2/3 (twice all the rest), else weak; runner-up shown as "Also possible: X (weak)"; no % anywhere (old aggregates too). F08-2: fixed the copy, not the sort ("the domain with the most live records first"): the sort matches how projects sort inside a group, and the brief keeps existing ordering unchanged. Gate: tsc app clean, vitest 115 files / 1141 tests, next build OK (binaries run directly: pnpm in this worktree aborts on the modules-purge prompt, not bypassed). e2e updated (purpose-explain: no % on any row, baseline rows Moderate/Weak; project-picker: intro copy) but NOT RUN: a :3102 preview for this worktree needs a .claude/launch.json entry, and that edit was refused by the platform; Playwright's own webServer runs `pnpm start` (same purge abort). Waiting on Toby: approve the launch entry, or run the e2e on :3101 after merge.

## Handoff

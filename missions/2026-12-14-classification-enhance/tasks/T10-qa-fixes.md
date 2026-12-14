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
- 2026-12-14T16:10:08Z Toby chose: hand off now, run the touched e2e on :3101 after merge (allowed by the acceptance criteria). Row -> review.
- 2026-12-14T16:10:08Z notification intent: review, candidate dc00bc7, to verified Orchestrator via ak-nudge; result below.
- 2026-12-14T16:10:16Z notification: ak-nudge review (board f557206) to arkiv-agent_orchestrator_claude-code_opus-5.5-med: queued, watcher live, message A995B0F2. Queued is not proof of receipt.

## Handoff
- **Candidate:** dc00bc79ec186e0d321a675a9eee2ca2c8bb3ab7 on `fix/classification-qa-fixes` (pushed), one commit on 068117a.
- **F08-1:** `lib/purpose-view.ts` `baselineStrength`: baseline-only and old decode:v1 results read "Moderate evidence" (no runner-up, or top share >= 2/3) or "Weak evidence" (otherwise); never strong. Runner-up shown as "Also possible: X (weak)". "Words in its names" kept. No % anywhere in the purpose section.
- **F08-2:** copy changed, sort unchanged: By domain intro reads "the domain with the most live records first" (`components/decode/project-panel.tsx`). Reason: matches the in-group sort and keeps existing ordering.
- **Tests:** purpose-view unit tests updated (+ mapping test); e2e purpose-explain (no % on any row, baseline rows Moderate/Weak) and project-picker (intro copy) updated.
- **Verify:** gate green at dc00bc7: app tsc clean, vitest 115 files / 1141 tests, next build OK. **Deviation (owner-approved):** the touched e2e have NOT run; run after merge on :3101: `PORT=3101 E2E_REUSE_SERVER=1 E2E_NETWORK=rabdi|tiramisu playwright test e2e/purpose-explain.e2e.ts e2e/project-picker.e2e.ts`. Reason: pnpm in this worktree aborts on the modules-purge prompt (not bypassed), and a :3102 launch entry edit was refused.
- **Untouched:** data/, :3101, indexers; no new deps; no Arkiv friction.

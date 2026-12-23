# T02: fresh blind check of T01

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch test/classification-blind5 from origin/feat/classification-patterns-2, worktree ~/dev/worktrees/arkiv-agent-classification-blind5; push this branch only. Never pnpm install there; set up per-package node_modules with cp -RP of the main checkout link dirs and copy packages/db/src/generated, so the bench runs T01 code

## Milestones
- [x] 60 projects (40 Rabdi, 20 Tiramisu) from all projects by a recorded seeded hash, excluding every handle in the parent mission's sets (fresh40, blind45, blind3, t12, t15, eval sets); judge from evidence only (judging-guide.md); commit judgements BEFORE outputs
- [x] Compare with T01's classifier on read-only snapshot copies: right/acceptable/wrong per network and strength; each wrong one with evidence

## Acceptance criteria
- [x] Commit order shows judgements first; data/ read-only; no new deps; hashed handles only; no person names or free text in tracked files

## Progress log
- 2026-12-23T14:24:16Z Drew 60 (40 Rabdi of 618 projects, 20 Tiramisu of 159) and committed judgements in bench/t02-judgements.json before producing outputs.
- 2026-12-23T14:25:23Z Compared on snapshots: 53 of 60 right or acceptable, main 50 of 60 on the same sample. Report: bench/t02-results.md.
- 2026-12-23T14:25:23Z Notification intent: one `review` nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh, keyed T02 + the review commit; the result is in the QA4 agent log.

## Handoff
- **Result:** 53 of 60 right or acceptable (47 right, 6 acceptable, 7 wrong). Rabdi 38 of 40, Tiramisu 15 of 20. Main on the same sample: 50 of 60. Nothing got worse. Full report: `bench/t02-results.md`.
- **Branch:** `test/classification-blind5`. Judgements `09c4a95` come before the results commit. Only mission files changed; no app code, no new dependencies.
- **Verify:** `git log --stat origin/feat/classification-patterns-2..`; rerun `bench/t02-compare.ts` with DATABASE_URL* on a snapshot copy.
- **Suggested follow-up (not started):** stop attestation words (claim, witness, grant, revoked, trust, ens) outvoting subject words; that accounts for 5 of the 7 misses.
- **Deviations:** the judge saw part of the first-stage word lists before judging (see Limits). Added a comparison with main, beyond the spec. The identity says opus-5.5-low as assigned; the session's model is opus-5.6-low. This branch's board copy is older than main's: take only the T02 row from it.

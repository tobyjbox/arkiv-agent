# T01: attestation words must not outvote subject words

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch feat/classification-identity, worktree ~/dev/worktrees/arkiv-agent-classification-identity (from main); push this branch only. Never pnpm install in the worktree; set up per-package node_modules as in your T11 note

## Inputs
- missions/_done/2026-12-14-classification-followups/bench/t02-results.md (+ .json, t02-judgements.json), missions/_done/2026-12-14-classification-followups/bench/followups.md, missions/_done/2026-12-14-classification-enhance/SCORING.md and judging-guide.md

## Finding
Five of QA4's seven misses are read as identity from claim, witness, attestation, verifier, grant, revoked, withdrawn, trust or ens, while the records are package reports, channel statements, ration and wage reports, security cases and gig-work incidents. One was decided by the first-stage vote (attestation, verifier, witness), so a stage-2 fix alone is not enough.

## Milestones
- [x] List every project whose identity result rests only on such words (count per network, by stage) in bench/identity.md, before changing rules
- [x] Fix by rule, not by project: such words support identity only next to real identity evidence (e.g. DID, credential, profile, KYC, passport, account ownership); otherwise the subject words decide, or a weak result, or Unclear when nothing else is readable
- [x] Re-bench all three networks: Unclear, every existing set, reference cases, runtime, and the full list of answers that change to or from identity (hashed handles). Update SCORING.md; bump the versions

## Acceptance criteria
- [ ] Unclear count not above live on the same snapshot; no existing set worse; genuine identity projects kept; Sorbet stays registry
- [x] Deterministic; privacy rules (T06/T13) and runtime budget kept; gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails or home paths

## Progress log
- 2026-12-24T11:01:01Z Milestone 1: bench/identity.md lists 39 of 69 identity results that rest only on vouching words (Rabdi 23: 6 stage 1, 17 stage 2; Tiramisu 16: 2 and 14; Sorbet 0), recorded before any rule change.
- 2026-12-24T11:06:26Z Milestones 2 and 3: fix in both stages, 12 new tests, benches on one snapshot, SCORING.md updated (candidate 6b8909f). Gate green.
- 2026-12-24T11:06:26Z Notification intent: key 2026-12-24-classification-identity:T01@6b8909f5417791d00b5854c4dcaf7a213bc21747:review; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med; route ak-nudge.sh; one attempt, not yet sent.

- 2026-12-24T11:06:37Z Notification result: queued, message 3F784818-34FC-470D-BF56-F176FF12D57C (board baa9e60 on the task branch). Not resending.

## Handoff
- **Candidate:** `6b8909f5417791d00b5854c4dcaf7a213bc21747` on `feat/classification-identity` (pushed), worktree `~/dev/worktrees/arkiv-agent-classification-identity`.
- **What changed:** `packages/decode/src/purpose.ts` (vouching words; stage 1), `context.ts` (stage 2 points and weak picks;
  `CLASSIFIER_VERSION` 6), `context-rules.ts` (rule access-consent; 5 words), `evidence.ts` (`EVIDENCE_VERSION` 7), tests
  `packages/decode/test/context-identity.test.ts`. Docs: `bench/identity.md`, `_done/2026-12-14-classification-enhance/SCORING.md`.
- **Numbers (one snapshot):** Unclear Rabdi 84/616 (live 85), Tiramisu 26/159 (live 26), Sorbet registry. Identity 69 to 46
  projects: 24 leave, 1 joins. Wrong per set (live): blind3 6 (7), blind45 5 (6), eval-set-s3b 3 (3), eval-set 3 (3),
  fresh40 9 (9), t12 4 (3), t15 3 (3), followups t02 2 (7). Runtime added: Rabdi 326 ms alone, up to 431 ms under load;
  Tiramisu 62 to 74 ms (budget 1.5 s).
- **Gate:** vitest 118 files, 1171 tests; `tsc --noEmit` clean for all 10 packages and apps; `next build` passes.
- **How to verify:** `node_modules/.bin/vitest run`; bench: `cd packages/indexer; ../ask/node_modules/.bin/tsx
  src/classify-bench.ts --network rabdi,tiramisu,sorbet --source-dir <data dir> --out <scratch> --candidate context
  --eval-set <abs path to a set .json>`.
- **Deviations, flagged:** (a) "No existing set worse" is not fully met: t12 has one more wrong answer, t-bb1074227c, where T12's
  judge said identity and two other judges said registry for its near-identical sisters. (b) No set is blind for this task; the t02
  set was tuned on, so T02's fresh sample is the real check. (c) Five unjudged moves rest on one thin word (listed in
  bench/identity.md); worth including in T02's targeted sample. (d) Playwright e2e not run; no UI code changed. (e) Merging bumps
  both versions: one full reclassification. (f) Board row edits are on this branch, not main, as the owner's standing grant
  covers pushing only the task branch.
- **Untouched:** data/, live indexes, running services. No new dependencies. No Arkiv friction found.


# T11: S5a: final benchmark write-up and open cases

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T09 (live 007e571)
- **Workspace:** branch docs/classification-s5, worktree ~/dev/worktrees/arkiv-agent-classification-s5 (from main); push this branch only. Don't run pnpm install in the worktree.

## Inputs
- classification_enhance.md Phase 5, Phase 6 and Handoff; ASSESSMENT §5 S5; bench/*.md; MISSION_LOG (live numbers 2026-12-14: Rabdi 24/617, Tiramisu 8/164, Sorbet 0/1).

## Milestones
- [x] Final benchmark on fresh snapshot copies of all three networks: Phase 5 table (baseline vs live), transition table, runtime and peak memory; tuning vs evaluation results separate
- [x] SCORING.md (in the mission folder): the evidence and scoring model in plain words (sources, weights, rules, fallback, strength words, Unclear), how to challenge a result, known limits
- [x] Sorbet regression: the seeded verified-contracts project moved registry -> files (moderate, baseline registry). Investigate and fix if the evidence supports registry (code change on this branch, tests); list the remaining unresolved cases and next steps. Phase 6 checklist ticked or explained

- [x] Security S13-L1 (T13, sec/classification-final, cherry-pick its it.fails test in packages/decode/test/evidence-security-final.test.ts): payload-key and payload-column terms pass only known vocabulary words (as values do), or need recurrence across 2+ records; turn the repro into a passing test; bump EVIDENCE_VERSION if evidence changes

## Acceptance criteria
- [x] Gate green if code changes; indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T16:09:31Z claimed; Sorbet regression reproduced on a snapshot copy (block 2051505): no rule fired and files out-scored registry 10.8 to 4.8 on S3b's own `compiler`, `solidity` (T09 files words) plus `blob`, `upload`, while the verification words (`sourcify`, `verifiedat`, `abihash`, code hashes) were in no archetype. Fix: combined-signal rule `contract-verification` (registry, 3 of 4 families: verified / compiler / code hash / compilation source); CLASSIFIER_VERSION 3. Sorbet now registry (strong, runner-up files). Unit 1141 pass, typecheck clean (all packages + app).
- 2026-12-14T16:13:18Z final bench on fresh snapshot copies of all three networks, five eval sets (eval-set, eval-set-s3b, fresh40, blind45, blind3): Unclear Rabdi 27/617, Tiramisu 8/164, Sorbet 0/1; blind45 10/45, blind3 14/45 wrong. Per-project diff vs live code: 0 changes on Rabdi and Tiramisu. SCORING.md and bench/final.md written. Gate: unit 1141, typecheck all, next build pass.
- 2026-12-14T16:16:59Z review d906471 superseded (S13-L1 folded in before the flip; no notification sent). Merged main (f8d98bd). ccf1c34: payload keys and column headers keep vocabulary and rule words only (rule words kept so rules like mev-analysis still see `extracted`), EVIDENCE_VERSION 4; T13's it.fails repro now passes, plus a test that known key words still count; two older tests updated (they expected unknown key words such as `net`, `size`). Re-bench, all five sets on all three networks: 0 classification changes from the key filter, every eval result unchanged. Docs updated to the rerun. Gate: unit 1143 (116 files), typecheck all, next build pass.
- 2026-12-14T16:17:17Z notification intent: event T11@6ad20a0:review (board db19216); recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified by ak-orch.sh thread); route ak-nudge.sh send --kind review; one attempt, no resend.

## Handoff
- **Candidate:** see the board row (`review <sha7>`) on branch `docs/classification-s5` (pushed). Commits: d6bd3af (`contract-verification` rule, CLASSIFIER_VERSION 3, unit test), d906471 (docs), f8d98bd (merge main), ccf1c34 (S13-L1 key filter, EVIDENCE_VERSION 4), then the docs refresh.
- **What changed:** (1) Sorbet regression fixed: S3b's `compiler`/`solidity` files words outvoted registry on Sorbet's verified-contracts project; a combined-signal rule (verified + compiler + code hash + compilation source, 3 of 4) reads it as registry (strong) again. 0 projects change on Rabdi or Tiramisu (per-project diff against the live code). (4) T13 S13-L1: payload keys and column headers give known words only (vocabulary or rule words), EVIDENCE_VERSION 4; changes no classification on any network. (2) `SCORING.md`: the evidence and scoring model in plain words, how to challenge a result, known limits. (3) `bench/final.md` (Phase 5 table for all three networks, transitions, runtime and memory, tuning vs evaluation sets, reviewed decisions, Phase 6 checklist, unresolved cases and next steps) and `bench/final-report.md` (raw harness output).
- **How to verify:** gate in the worktree: `node_modules/.bin/vitest run` (116 files, 1143 tests), per-package `tsc --noEmit -p .`, `next build`. Bench: `cd packages/indexer; ../ask/node_modules/.bin/tsx src/classify-bench.ts --network rabdi,tiramisu,sorbet --source-dir <data dir> --out <scratch> --candidate context --eval-set <absolute path to bench/blind45.json>` (Sorbet shows registry, no transition).
- **Deviations, flagged:** (a) the blind accuracy bar is still missed (blind45 22%, blind3 31%), as the owner accepted; T12 re-judges independently. (b) The Sorbet fix is tuned on Sorbet's only project (no held-out case there). (c) Playwright e2e not rerun (T08 ran 79/79 on 007e571; the rule changes no Rabdi/Tiramisu result and no UI code changed). (d) Bench Rabdi Unclear 27 vs live 24, not investigated. (e) Merging bumps CLASSIFIER_VERSION to 3 and EVIDENCE_VERSION to 4: the next aggregate regathers evidence and reclassifies every project once (history cache too); owner OK needed for merge and indexer restart.
- **Worktree note for others:** per-package `node_modules` must be copies of the main checkout's link dirs (`cp -RP`), not absolute symlinks, or `@arkiv-agent/*` resolves to main's source and the bench silently tests main; also copy the gitignored `packages/db/src/generated`.
- **Untouched:** data/, live indexes, :3101, indexers. No new dependencies. No Arkiv friction found.

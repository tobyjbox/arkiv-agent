# T11: S5a: final benchmark write-up and open cases

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T09 (live 007e571)
- **Workspace:** branch docs/classification-s5, worktree ~/dev/worktrees/arkiv-agent-classification-s5 (from main); push this branch only. Don't run pnpm install in the worktree.

## Inputs
- classification_enhance.md Phase 5, Phase 6 and Handoff; ASSESSMENT §5 S5; bench/*.md; MISSION_LOG (live numbers 2026-12-14: Rabdi 24/617, Tiramisu 8/164, Sorbet 0/1).

## Milestones
- [ ] Final benchmark on fresh snapshot copies of all three networks: Phase 5 table (baseline vs live), transition table, runtime and peak memory; tuning vs evaluation results separate
- [ ] SCORING.md (in the mission folder): the evidence and scoring model in plain words (sources, weights, rules, fallback, strength words, Unclear), how to challenge a result, known limits
- [ ] Sorbet regression: the seeded verified-contracts project moved registry -> files (moderate, baseline registry). Investigate and fix if the evidence supports registry (code change on this branch, tests); list the remaining unresolved cases and next steps. Phase 6 checklist ticked or explained

## Acceptance criteria
- [ ] Gate green if code changes; indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T16:09:31Z claimed; Sorbet regression reproduced on a snapshot copy (block 2051505): no rule fired and files out-scored registry 10.8 to 4.8 on S3b's own `compiler`, `solidity` (T09 files words) plus `blob`, `upload`, while the verification words (`sourcify`, `verifiedat`, `abihash`, code hashes) were in no archetype. Fix: combined-signal rule `contract-verification` (registry, 3 of 4 families: verified / compiler / code hash / compilation source); CLASSIFIER_VERSION 3. Sorbet now registry (strong, runner-up files). Unit 1141 pass, typecheck clean (all packages + app).

## Handoff

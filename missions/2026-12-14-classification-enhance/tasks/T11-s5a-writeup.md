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

- [ ] Security S13-L1 (T13, sec/classification-final, cherry-pick its it.fails test in packages/decode/test/evidence-security-final.test.ts): payload-key and payload-column terms pass only known vocabulary words (as values do), or need recurrence across 2+ records; turn the repro into a passing test; bump EVIDENCE_VERSION if evidence changes

## Acceptance criteria
- [ ] Gate green if code changes; indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths; Arkiv friction logged if any

## Progress log

## Handoff

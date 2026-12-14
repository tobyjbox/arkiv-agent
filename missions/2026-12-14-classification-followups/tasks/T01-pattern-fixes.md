# T01: classifier pattern fixes (T15 misses)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch feat/classification-patterns-2, worktree ~/dev/worktrees/arkiv-agent-classification-patterns-2 (from main); push this branch only. Never pnpm install in the worktree; set up per-package node_modules as in your T11 note

## Inputs
- missions/_done/2026-12-14-classification-enhance/bench/t15-results.md (+ .json), SCORING.md, judging-guide.md, bench/final.md.

## Milestones
- [ ] Monitoring/scanner/tracker of DeFi sites -> telemetry (monitoring rule beats finance words when the dataset is about observing, not transacting)
- [ ] Purpose words no longer left Unclear (T15 cases: episodes/verdicts, licensed clips, others); Files only with file evidence (swarm/sha cases); shops/dispatch to the evidenced domain
- [ ] Re-bench all three networks (Unclear per network, every existing set, reference cases, runtime); update SCORING.md and a bench/followups.md; CLASSIFIER_VERSION bump

## Acceptance criteria
- [ ] Unclear not above live (Rabdi 13.9%, Tiramisu 16.0%); reference cases, negatives and Sorbet registry still pass; deterministic; privacy rules (T06/T13) kept; runtime budget kept
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths

## Progress log

## Handoff

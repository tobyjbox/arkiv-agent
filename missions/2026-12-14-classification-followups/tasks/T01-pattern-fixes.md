# T01: classifier pattern fixes (T15 misses)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch feat/classification-patterns-2, worktree ~/dev/worktrees/arkiv-agent-classification-patterns-2 (from main); push this branch only. Never pnpm install in the worktree; set up per-package node_modules as in your T11 note

## Inputs
- missions/_done/2026-12-14-classification-enhance/bench/t15-results.md (+ .json), SCORING.md, judging-guide.md, bench/final.md.

## Milestones
- [x] Monitoring/scanner/tracker of DeFi sites -> telemetry (monitoring rule beats finance words when the dataset is about observing, not transacting)
- [x] Purpose words no longer left Unclear (T15 cases: episodes/verdicts, licensed clips, others); Files only with file evidence (swarm/sha cases); shops/dispatch to the evidenced domain
- [x] Re-bench all three networks (Unclear per network, every existing set, reference cases, runtime); update SCORING.md and a bench/followups.md; CLASSIFIER_VERSION bump

## Acceptance criteria
- [ ] Unclear not above live (Rabdi 13.9%, Tiramisu 16.0%); reference cases, negatives and Sorbet registry still pass; deterministic; privacy rules (T06/T13) kept; runtime budget kept
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths

## Progress log
- 2026-12-14T17:23Z claimed (c5f7cef); worktree from main (T14).
- 2026-12-14T17:27Z d8351cd: monitoring and creator-content rules, purpose words, sha/swarm generic. T15 set 58/60. Board 2/3 (df0b445).
- 2026-12-14T17:31Z generic sha/swarm sent 17 Rabdi Files apps to Unclear (99, above live); 438bdaa makes them 1-point reference words, adds expense-receipts and landlord, drops `app` from monitoring targets.
- 2026-12-14T17:40Z re-bench all sets (bench/followups.md); gate green. -> review.
- 2026-12-14T17:36Z notification intent: review T01 candidate 64ba166df4a8e5ce768e160815b3b3748e3999eb (board 5127c3a) to the verified Orchestrator (ak-orch.sh thread) via ak-nudge.sh send; one attempt, never resend.

## Handoff
- **What changed:** `packages/decode/src/context-rules.ts` (rules site-monitoring, creator-content, expense-receipts; words for
  agents, civic, logistics, social, marketplace), `context.ts` (`sha`/`swarm` reference words worth 1 point;
  `CLASSIFIER_VERSION` 5), `evidence.ts` (`EVIDENCE_VERSION` 6), tests `packages/decode/test/context-followups.test.ts`.
  Docs: `bench/followups.md` (this mission), `_done/2026-12-14-classification-enhance/SCORING.md`.
- **Branch:** `feat/classification-patterns-2`, worktree `~/dev/worktrees/arkiv-agent-classification-patterns-2`.
- **Numbers:** Unclear Rabdi 84/617 (13.6%, live 87), Tiramisu 26/163 (16.0%, = live), Sorbet registry. Wrong per set
  (live in brackets): blind3 7 (7), blind45 6 (7), eval-set-s3b 3 (3), eval-set 3 (3), fresh40 8 (7), t12 3 (4),
  t15 2 (12). Rabdi +339-471 ms aggregate, Tiramisu +68-78 ms (budget 1.5 s).
- **How to verify:** `node_modules/.bin/vitest run` (117 files, 1159 tests); per-package `tsc --noEmit -p .`; `next build`.
  Bench: `cd packages/indexer; ../ask/node_modules/.bin/tsx src/classify-bench.ts --network rabdi,tiramisu,sorbet
  --source-dir <data dir> --out <scratch> --candidate context --eval-set <abs path to a set .json>`.
- **Deviations, flagged:** (a) fresh40 has one more wrong answer than live: two copies of the team spend-receipts app,
  which the fresh40 judge calls social and T15's judge registry/finance; no answer satisfies both (bench/followups.md).
  (b) `sha`/`swarm` stay file evidence when they are the only words (making them generic raised Unclear above live);
  they no longer outweigh a domain word. (c) Two T15 misses remain: r-f7b1074806 (civic street reports, marketplace
  weak) and r-0a062e3864 (agents, now Unclear instead of files). (d) No set is blind for T01; T02 is the real check.
  (e) Playwright e2e not run; no UI code changed, new subcategories (monitoring, creator-content, expenses) render
  through the generic path. (f) Merging bumps both versions: one full reclassification and a history-cache refresh.
- **Untouched:** data/, live indexes, running services. No new dependencies. No Arkiv friction found.

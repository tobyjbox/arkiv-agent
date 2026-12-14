# T14: fix the T12 error patterns

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T11 (accepted 6ad20a0, unmerged), T12 (done)
- **Workspace:** branch feat/classification-patterns, cut from origin/docs/classification-s5 (so T11's work is included), worktree ~/dev/worktrees/arkiv-agent-classification-patterns; push this branch only. Never pnpm install in the worktree (copy link dirs as your T11 note says)

## Owner decision (verbatim)
> Fix patterns
(Answer to: fix the three patterns from QA2's blind check and accept Unclear around 10%, or keep the live result.)

## Inputs
- bench/t12-results.md and bench/t12-judgements.json (QA2's blind judgements; now usable for tuning), judging-guide.md, SCORING.md, bench/final.md.

## Milestones
- [x] Files only with real file evidence (file signatures, media content types, file/blob/chunk/cid/manifest/upload/mime/filename words, or related files projects); id-only, name-only and uncorroborated opaque projects go back to Unclear
- [x] Purpose words no longer left Unclear: payments (payer, payee, amount, usd, permit, spender, merchant), security findings (severity, weakness, reentrancy, audit), registries (charity, taxonomy), agent tools (recall, mcp), signer/delegate change monitoring, savings circles; hackathon/judging (team, track, submission, judge, scorecard, dossier) outweighs arena/battle naming; other T12 single misses where the evidence supports it
- [x] Re-bench all networks: Unclear per network (accept around 10%; report it), T12 sample before/after (now a tuning set: report, don't gate on it), eval sets, reference cases, runtime; update SCORING.md and bench/final.md

## Acceptance criteria
- [x] Reference cases and negatives still pass; Sorbet stays registry; deterministic; T06/T13 privacy rules kept; runtime budget kept
- [x] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths
- [x] Bump CLASSIFIER_VERSION; the orchestrator gets a fresh blind judge (T15) before go-live

## Progress log
- 2026-12-14T16:58:31Z claimed; worktree from origin/docs/classification-s5 plus main (t12 files). Reproduced T12 on fresh snapshots (29/60 wrong). Changes: files only with file evidence (a Files-vocabulary word or file signature, own or related) for the opaque fallback and weak picks; weak picks need an own strong word; one-value guard dropped; `anchor` generic (lone anchor marks id-only apps, judged Unclear in three samples); vocabulary from T12 (payments, security findings, charity, monitoring, email, key rotation, job posting, citations, reviewer verdicts); rules payments, security-findings, agent-tools, savings-circle, judged-competition (agents: S3 and fresh40 judges said agents for the same AI-judged competition family, T12 accepts agents). Iterated on all eval sets: every set equal or better than live. CLASSIFIER_VERSION 4, EVIDENCE_VERSION 5. Unit 1150, typecheck clean.
- 2026-12-14T17:01:54Z final bench, six sets on all three networks: Unclear Rabdi 87/617 (14.1%), Tiramisu 26/163 (16.0%), Sorbet 0/1 (registry). Wrong (Rabdi+Tiramisu): T12 4/60 (tuning; live 29), blind3 7/45 (live 14), blind45 7/45 (live 10), eval-set-s3b 3/62 (live 4), eval-set 3/62 (live 10), fresh40 7/40 (live 7). Rabdi +353-410 ms. SCORING.md and bench/final.md updated. Gate: unit 1150, typecheck all, next build pass.
- 2026-12-14T17:02:07Z notification intent: event T14@4e8906f:review (board ec186fc); recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified by ak-orch.sh thread); route ak-nudge.sh send --kind review; one attempt, no resend.

## Handoff
- **Candidate:** see the board row (`review <sha7>`) on branch `feat/classification-patterns` (pushed). Commits: 5014875 (merge main for the T12 files), 6d44a35 (code and tests), then the docs commit.
- **What changed:** (1) Files only with file evidence: the opaque fallback and weak Files picks need a file signature, media content type or a Files-vocabulary word (own or related); id-only, name-only and uncorroborated opaque projects go to Unclear. (2) Weak picks need an own strong word; the one-value guard is dropped; a lone `anchor` is generic (EVIDENCE_VERSION 5). (3) T12 vocabulary (payer, payee, spender, weakness, reentrancy, charity, monitoring, detected, email, mls, rotated, posting, citation, reviewer, ...) and rules payments, security-findings, agent-tools, savings-circle, judged-competition. CLASSIFIER_VERSION 4. (4) SCORING.md and bench/final.md (T14 section first, T11 numbers kept below), final-report.md is T14's raw output.
- **Numbers:** Unclear Rabdi 87/617 (14.1%), Tiramisu 26/163 (16.0%), Sorbet 0 (registry). Every evaluation set equal or better than live: blind3 7/45 (live 14), blind45 7/45 (live 10), eval-set-s3b 3/62 (4), eval-set 3/62 (10), fresh40 7/40 (7); T12 (tuning) 4/60 (29). Rabdi +353-410 ms, Tiramisu +70-81 ms.
- **How to verify:** gate in the worktree (`node_modules/.bin/vitest run`: 116 files, 1150 tests; per-package `tsc --noEmit -p .`; `next build`). Bench: `cd packages/indexer; ../ask/node_modules/.bin/tsx src/classify-bench.ts --network rabdi,tiramisu,sorbet --source-dir <data dir> --out <scratch> --candidate context --eval-set <absolute path to bench/t12-judgements.json or blind3.json ...>`.
- **Deviations, flagged:** (a) Unclear is 14.1% / 16.0%, above the ~10% the owner accepted. The rest is apps with no purpose words (Rabdi: 52 with no known word plus 18 with a lone `anchor`, 11.3%; Tiramisu: 16 `quire` copies plus 4, 12.3%); going lower means labelling projects with no evidence. (b) Judged competitions are read as agents/judging, not registry: the S3 and fresh40 judges said agents, T12's judge accepted agents, blind45's judge expects registry for one. (c) No set is blind for T14 any more (all were compared during tuning); T15 is the real check. (d) Playwright e2e not run; no UI code changed, new subcategories render through the existing generic path. (e) Merging bumps CLASSIFIER_VERSION 4 and EVIDENCE_VERSION 5: the next aggregate reclassifies everything once and the history cache refreshes.
- **Untouched:** data/, live indexes, :3101, indexers. No new dependencies. No Arkiv friction found.

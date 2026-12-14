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
- [ ] Files only with real file evidence (file signatures, media content types, file/blob/chunk/cid/manifest/upload/mime/filename words, or related files projects); id-only, name-only and uncorroborated opaque projects go back to Unclear
- [ ] Purpose words no longer left Unclear: payments (payer, payee, amount, usd, permit, spender, merchant), security findings (severity, weakness, reentrancy, audit), registries (charity, taxonomy), agent tools (recall, mcp), signer/delegate change monitoring, savings circles; hackathon/judging (team, track, submission, judge, scorecard, dossier) outweighs arena/battle naming; other T12 single misses where the evidence supports it
- [ ] Re-bench all networks: Unclear per network (accept around 10%; report it), T12 sample before/after (now a tuning set: report, don't gate on it), eval sets, reference cases, runtime; update SCORING.md and bench/final.md

## Acceptance criteria
- [ ] Reference cases and negatives still pass; Sorbet stays registry; deterministic; T06/T13 privacy rules kept; runtime budget kept
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails, home paths
- [ ] Bump CLASSIFIER_VERSION; the orchestrator gets a fresh blind judge (T15) before go-live

## Progress log
- 2026-12-14T16:58:31Z claimed; worktree from origin/docs/classification-s5 plus main (t12 files). Reproduced T12 on fresh snapshots (29/60 wrong). Changes: files only with file evidence (a Files-vocabulary word or file signature, own or related) for the opaque fallback and weak picks; weak picks need an own strong word; one-value guard dropped; `anchor` generic (lone anchor marks id-only apps, judged Unclear in three samples); vocabulary from T12 (payments, security findings, charity, monitoring, email, key rotation, job posting, citations, reviewer verdicts); rules payments, security-findings, agent-tools, savings-circle, judged-competition (agents: S3 and fresh40 judges said agents for the same AI-judged competition family, T12 accepts agents). Iterated on all eval sets: every set equal or better than live. CLASSIFIER_VERSION 4, EVIDENCE_VERSION 5. Unit 1150, typecheck clean.

## Handoff

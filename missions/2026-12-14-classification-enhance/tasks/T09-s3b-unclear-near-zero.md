# T09: S3b: drive Unclear to near zero

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T05 (merged 6b26790)
- **Workspace:** branch feat/classification-coverage, worktree ~/dev/worktrees/arkiv-agent-classification-coverage (created by the orchestrator from main); push this branch only

## Objective (owner, verbatim)
> ok just to be clear the objective here is to REDUCE the number of projects classified as Unclear to near zero. Please ensure that objective is achieved.

Operating definition (PLAN Amendments): per network Unclear ≤ 5% of projects (Rabdi ≤ 31/617, Tiramisu ≤ 8/164); Unclear only when a project has no readable evidence at all. Thin evidence → a classification with strength **weak**, not Unclear.

## Milestones
- [x] Analyse the remaining Unclear on Rabdi (394) and Tiramisu (106) from snapshot copies: bucket them (no matching word; one word; generic-only; conflicting rules; only binary/hex payloads; no payload; test/load/demo data; undecoded). Write bench/unclear-analysis.md with counts and sanitised examples per bucket and the plan per bucket
- [x] Widen evidence and decision: e.g. a fallback that takes the best-scoring archetype on any non-generic evidence as **weak** (with runner-up as alternative); much broader stage-2 vocabulary per archetype; dataset/namespace name tokens; content types; structural shape signals (coordinates, timestamps+metrics, key-value config, file/CID refs); creator-level context (same creator + namespace); if the evidence supports it, a new honest primary archetype for test/benchmark/demo data rather than forcing a domain (raise it with the orchestrator before adding: owner approves new primaries). Keep name/ID/wallet overrides forbidden
- [ ] Accuracy guard: the S3 evaluation set re-judged blind of the new outputs (record method), plus a fresh sample of 40 former-Unclear projects judged before seeing results; wrong ≤ 10% on each; report weak/moderate/strong split
- [x] Harness: before/after per network (vs baseline and vs S3), transition tables; runtime within budget (S2+S3+S3b added ≤1.5 s on Rabdi every run)

- [ ] 2026-12-14T14:57:13Z OWNER DECISION ("Extend evidence first"): option (c). Extend S2 evidence (e.g. wider categorical value sample, payload content beyond keys within the T06 allow-list, schema descriptions/content types), then re-tune on the tuning data only; draw a NEW blind sample (≥40 former-Unclear, judged from evidence before outputs are seen, committed first). Both bars must hold: Unclear ≤5% per network AND wrong ≤10% on the new blind sample and the S3 set. Re-check privacy (T06 rules) for any new evidence source; keep the runtime budget

- [ ] 2026-12-14T15:14:51Z OWNER DECISION ("Another round"): round 2. Draw and judge a THIRD blind sample (≥45 former-Unclear, new seed, excluding fresh40/blind45/eval sets) and commit it before any round-2 code; write the judging guide first (incl. how opaque-binary-only projects are judged) and commit it with the sample. Tune only on non-blind data (fresh40 and blind45 may now be used for tuning). Focus: the opaque->files rule (require corroboration, e.g. file signatures, media content types, file/blob/chunk/CID-shaped names, or related files projects) and the misread patterns from blind45. Both bars must hold on the third sample: Unclear ≤5% per network AND wrong ≤10%; S3 set still ≤10%; runtime and privacy rules kept

## Acceptance criteria
- [ ] Unclear ≤ 5% on Rabdi and Tiramisu (Sorbet reported); any project left Unclear listed by bucket with why it has no readable evidence
- [ ] Reference cases and negatives from S1/S3 still pass; deterministic under row order; T06 privacy rules kept (terms only, allow-list)
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no RPC; no new deps (never axe-core); no session IDs, emails, home paths; Arkiv friction logged if any
- [ ] Coordinate with T07 (coder, S4 UI): keep the Purpose contract from S3 (add fields only if needed and tell the orchestrator)

## Progress log
- 2026-12-14T14:44Z fresh-40 former-Unclear sample judged blind from term lists and committed (28d3957) before any S3b code.
- 2026-12-14T14:58Z WIP: weak fallback (whole-point lead; tie-breaks: strong-term count, source rank, own prevalence; full tie and rule conflicts stay Unclear), opaque-binary -> files (weak), related-only -> weak when clear, S3b vocabulary; CLASSIFIER_VERSION 2. eval-set-s3b.json: the 14 old-Unclear entries re-judged under the owner definition (4 had outputs seen first, flagged). Bench on snapshot copies: Rabdi 394->58, Tiramisu 106->29 Unclear; S3 tests all pass. Not at target yet.
- 2026-12-14T14:54Z BLOCKED on a decision (owner via orchestrator): the two acceptance bars conflict with the evidence S2 collects. Current (A): Unclear Rabdi 42/617 (6.8%), Tiramisu 17/164 (10.4%); S3 set re-judged 4/62 wrong; fresh 40 blind 7/40 wrong (17.5%, over 10%). Without the value-only guard (B): 32 and 15 Unclear, S3 set 9/62 wrong. Fresh 40 outputs are now seen, so more tuning against them would spoil the blind check. Options in bench/unclear-analysis.md section 5. Next action: orchestrator/owner picks (a) accept A and relax the 5% bar, (b) take B and relax the accuracy bar, or (c) fund an S2 evidence extension (wider value sample, payload content, schema descriptions) with a new blind sample. Gate: unit 1130 pass, typecheck clean; build not run.
- 2026-12-14T14:54Z Notification intent: one blocked nudge to the orchestrator (ak-nudge, kind blocked), keyed T09 + blocker commit; attempt state recorded in the agent log.
- 2026-12-14T15:08Z option (c) done, BLOCKED again on a decision. Blind45 drawn and judged first (a9de459). Evidence v3 (wider values; payload values, plain text, media signatures and content types, all filtered to known vocabulary words) plus about 45 tuning-pool words. Snapshot 14:59Z: Unclear Rabdi 27/617 (4.4%), Tiramisu 8/164 (4.9%): bar met. S3 set 4/62 wrong: met. Blind45 10/45 wrong (22%): NOT met; 5 of the 10 come from the S3b opaque->files rule. Runtime +316-352 ms. Gate: unit 1131 pass, typecheck clean (all packages), next build passes. Details: bench/unclear-analysis.md section 6. Decision needed (owner via orchestrator).
- 2026-12-14T15:08Z Notification intent: event 2026-12-14-classification-enhance:T09@15a3638:blocked; one blocked nudge to the orchestrator (ak-nudge, recipient from ak-orch.sh thread), board 3c19ab1; attempt state recorded in the agent log.
- 2026-12-14T15:20Z Round 2 done, BLOCKED on a definition decision. Guide + blind3 committed first (6bb9e8b). Opaque->files now needs corroboration; 15 tuning-data words. Snapshot 14:59Z: Unclear Rabdi 93/617 (15.1%), Tiramisu 27/164 (16.5%); S3 set 3/62; blind3 9/45 wrong (20%; Tiramisu 0/15). Under the guide, families with no purpose words (Tiramisu 16 quire = 9.8%; Rabdi ~52 = 8.4%) make the 5% bar unreachable without wrong labels. Options in analysis section 7: Unclear over evidenced projects only; count apps not wallets; or ship (c) 15a3638. Unit 1131 pass, typecheck clean.
- 2026-12-14T15:20Z Notification intent: event 2026-12-14-classification-enhance:T09@8fd8ac3:blocked; one blocked nudge to the orchestrator (ak-nudge), board 004311d; attempt state in the agent log.
- 2026-12-14T15:25Z Owner decision (relayed by the orchestrator, mission log 15:22:23Z): ship round 1, option (c). Round-2 code reverted in 7982789 (decode src identical to 15a3638); round-2 docs kept. Final bench, gate green, handoff written, row -> review.
- 2026-12-14T15:25Z Notification intent: event 2026-12-14-classification-enhance:T09@48a6269:review; one review nudge to the orchestrator (ak-nudge), board 7871fed; attempt state in the agent log.

## Handoff

**Candidate:** branch `feat/classification-coverage`, the commit named in the board row (classifier = option (c), same decode code as 15a3638; owner chose to ship it).

**What changed (vs main's S3):**
- `packages/decode/src/context.ts`: S3b weak fallback (best reading leading by a whole point, tie-breaks, value-only guard), related-only weak pick, opaque payloads read as files (weak), `fallback: false` switch (S3-only, for sampling). CLASSIFIER_VERSION 2; ClassifierId stays `context@1`; the Purpose contract is unchanged (new internal source `payload-value` is shown as `payload-field`).
- `packages/decode/src/evidence.ts`, `payload-keys.ts`: EVIDENCE_VERSION 3. Values from 8 fields x 16 values; payload string values, plain-text previews, media signatures and content types, kept only as known vocabulary words (T06 privacy rule, tested in evidence-security.test.ts).
- `packages/decode/src/context-rules.ts`: S3b and option (c) vocabulary.
- `packages/decode/src/decode.ts`: `fallback` option through `contextClassifier`/`decodeAggregates`.
- `packages/indexer/src/{classify-unclear,blind-sample}.ts`: analysis and blind-sampling tools (offline, snapshot copies only).
- Evidence: `bench/unclear-analysis.md` (sections 1-7), `fresh40.json`, `blind45.json`, `blind3.json`, `judging-guide.md`, `eval-set-s3b.json`.

**Final numbers** (bench on fresh read-only snapshot copies, 2026-12-14 about 15:25Z; Rabdi block 1937720, Tiramisu 3205843):

| | Rabdi | Tiramisu |
| --- | ---: | ---: |
| Unclear | 27/617 (4.4%) | 8/164 (4.9%) |
| S3 set wrong (eval-set-s3b) | 3/42 | 1/20 |
| blind45 wrong (judged blind, round 1) | 7/30 | 3/15 |
| blind3 wrong (round-2 guide) | 11/30 | 3/15 |
| Added aggregate time | 326-350 ms | 67-103 ms |

Gate: unit 1131 pass, typecheck clean in every package, `next build` passes. Indexes read only via snapshot copies; no RPC; no new dependencies.

**Deviations, flagged:**
- The blind accuracy bar is **not met**: blind45 10/45 (22%), blind3 14/45 (31%). The owner accepted this when choosing to ship round 1. blind3's guide doesn't accept files for opaque projects with no other evidence, so the opaque rule accounts for most of its misses.
- Tiramisu sits exactly at the 5% limit (8/164); a few new empty projects will push it over.
- Every S3b pick is `weak`; Files is the largest receiver (opaque payloads), so the domain filter will show many small Files projects.
- Sorbet was not benched in the final run.

**How to verify:** `cd packages/indexer; ../ask/node_modules/.bin/tsx src/classify-bench.ts --network rabdi,tiramisu --source-dir <data dir> --out <scratch> --candidate context --eval-set <absolute path to bench/eval-set-s3b.json>` (repeat with blind45.json / blind3.json; give the eval set as an absolute path).


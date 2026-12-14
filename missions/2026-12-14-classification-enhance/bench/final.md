# S5a: final benchmark and review (T11)

Recorded 2026-12-14 by T11 (coder2) on `docs/classification-s5`: the live classifier (007e571) plus
the T11 Sorbet fix (`contract-verification` rule, `CLASSIFIER_VERSION` 3) and the T13 S13-L1 privacy fix (payload keys and column headers give known words only, `EVIDENCE_VERSION` 4). How the classifier works:
`../SCORING.md`. Raw harness output: `final-report.md`.

**Method.** `pnpm bench:classify --network rabdi,tiramisu,sorbet --candidate context --source-dir
<main checkout>/data --out <scratch dir outside the repo> --eval-set <set>`, once per evaluation set.
Each run copies every index with `sqlite3 .backup` (source opened read-only) and the seed profile,
classifies the copy with the baseline and the candidate, and deletes the copy. Nothing read `data/`
directly or touched a running service. "Harness candidate vs stored decode: 0 mismatches" on every
network: the harness reproduces the production decode exactly. Peak memory is the whole benchmark
process (both classifiers in one run).

| Network | Indexed block | Snapshot sha256 (first 16) | Seed profile |
| --- | ---: | --- | --- |
| Rabdi | 1939241 | `caad28c38d549ede` | none |
| Tiramisu | 3207366 | `adfbcacc624161a8` | none |
| Sorbet | 2051740 | `eddd1be00b4c55a4` | `265824cec6353b20` |

## Before and after (Phase 5)

Baseline = the stage-1 name vote (as before this mission). Enhanced = context@3.

| Metric | Rabdi base | Rabdi enh. | Tiramisu base | Tiramisu enh. | Sorbet base | Sorbet enh. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Total projects | 617 | 617 | 164 | 164 | 1 | 1 |
| Classified | 196 | 590 | 46 | 156 | 1 | 1 |
| Unclear | 421 (68%) | 27 (4.4%) | 118 (72%) | 8 (4.9%) | 0 | 0 |
| Finance | 12 | 55 | 2 | 14 | 0 | 0 |
| Changing category | | 417 | | 115 | | 0 |
| Unclear now classified | | 394 | | 110 | | 0 |
| Classified now Unclear | | 0 | | 0 | | 0 |
| Wrong in reviewed sample (blind45 + blind3) | 43/60 | 18/60 | 21/30 | 6/30 | 0/1 | 0/1 |
| Classification runtime | 4.4 ms | 352 ms | 1.4 ms | 64 ms | 0.1 ms | 0.6 ms |
| Total aggregate runtime | 4.3 s | 4.7 s (+381 ms) | 3.7 s | 3.8 s (+64 ms) | 0.1 s | 0.1 s |
| Peak memory (process) | 772-811 MB | same run | 336-349 MB | same run | 185-186 MB | same run |

- Added time is the whole S2+S3+S3b cost in the aggregate step (evidence, classification, cache);
  across the five final runs Rabdi added 313-381 ms and Tiramisu 62-71 ms, within the 1.5 s budget. The history read (1.2 s on
  Rabdi) runs after the aggregate is stored, at most every 15 minutes, and is not in these figures.
- Live check (orchestrator, 15:54Z on :3101): Rabdi 24 Unclear, Tiramisu 8, Sorbet 0. The bench's 27
  on Rabdi is three more than live; not investigated (newer block, and the live aggregate keeps its
  history warm).
- Sorbet's one project is genesis-seeded (field names and top values from the seed profile, no
  payload previews); there are no written projects. 56 of its 60 live written records are not
  decoded yet (outside the catalogue and every classifier).
- The baseline's "wrong" counts are high because the blind guides count Unclear as wrong when the
  project has one readable purpose word (owner's definition, S3b).

## Category transitions

Rabdi (417 changes; full table in `final-report.md`): Unclear to files 171, agents 40, finance 38,
identity 31, marketplace 25, telemetry 25, registry 23, social 17, game 13, civic 4, logistics 4,
betting 2, health 1. Between categories: agents to finance 4, agents to identity 4, agents to game
3, finance to marketplace 2, game to finance 2, and nine single moves (one of them finance to
betting, the price-betting reference case).

Tiramisu (115 changes): Unclear to files 33, registry 17, civic 15, identity 14, finance 9, social
5, health 4, marketplace 4, logistics 3, telemetry 3, agents 2, game 1. Between categories: agents to
finance 2, identity to finance 1, registry to health 1, telemetry to health 1.

Sorbet: no change (registry). Before the T11 fix it moved registry to files (see below).

**What the T11 fix changes.** Per project, context@3 against the live code (context@2, main
c7ee490+) on snapshots taken minutes apart: 0 differences on Rabdi (617) and Tiramisu (164). Only
Sorbet's project moves (files back to registry).

**What the S13-L1 fix changes.** Per project, before and after the key filter (both CLASSIFIER_VERSION
3): 0 differences on all three networks, and every evaluation set gives the same answers. The
dropped key and header words were never in the vocabulary or a rule, so they never scored.

## Accuracy: tuning and evaluation kept apart

Wrong = the judge's expected category and its acceptable alternatives both differ from the result.
How each sample was drawn, and every expected answer with its evidence, is in the files named.

| Set | Role for the shipped code | Size | Baseline wrong | Enhanced wrong |
| --- | --- | ---: | ---: | ---: |
| S1 fixtures (`packages/decode/test/fixtures/classification`) | tuning | 11 cases | see `context.md` | 0 (unit tests) |
| `fresh40.json` (S3b, Unclear-after-S3, judged from term lists) | seen while tuning S3b round 1 | 40 | 22 | 7 (17.5%) |
| `eval-set.json` (S3 set, fixed before any S3 code, S3 judgments) | evaluation (S3) | 62 | 1 | 10 (16%) |
| `eval-set-s3b.json` (same set, the 14 former-Unclear re-judged under the owner's definition; 4 outputs seen first) | evaluation, partly seen | 62 | 1 | 4 (6.5%) |
| `blind45.json` (drawn and judged before S3b round 1 code; outputs opened once after) | **held-out evaluation** | 45 | 29 | **10 (22%)** |
| `blind3.json` (drawn after round 1, stricter `judging-guide.md`; shipped code never tuned on it) | **held-out evaluation** | 45 | 35 | **14 (31%)** |

- The evaluation results are the fair measure. The S3b target was ≤ 10% wrong on a blind sample;
  it is **not met** (22% and 31%). The owner chose to ship round 1 with this known (mission log
  15:22Z), and T12 re-judges a fresh sample independently.
- On `eval-set.json`, 9 of the 10 misses are projects the S3 judges expected Unclear, 8 of them now
  read as files (weak); the owner's later definition makes Unclear wrong for
  readable projects, which is why the re-judged set shows 4.

**Reviewed decisions (examples).**
- Improvement: a securities app, baseline marketplace, now finance/securities (moderate); the price-betting reference case, baseline finance, now
  betting/price-predictions (strong).
- Improvement: Canton-style market-data project (and its renamed copy) finance/market-data (strong)
  from quote checks, execution comparisons and price gaps; live since 15:54Z.
- Regression found and fixed: Sorbet's verified-contracts registry read as files (moderate) after
  S3b added `compiler`, `solidity` and `abi` to files. Fixed by the `contract-verification` rule.
- Wrong but weak: opaque-payload projects with no other words read as Files (most misses on the S3
  set); a test fixture read as agents; on blind3, single-word cases the one-value guard leaves
  Unclear (`unclear-analysis.md` §7).

## Sorbet regression (T11 milestone 3)

- **Symptom.** Live since 007e571: Sorbet's seeded project registry to files (moderate, runner-up
  registry). QA T04 U3 had made it registry on purpose (`verified`, `compilation` in the baseline).
- **Cause.** No rule fired, so it was a plain score: files 10.8 (`blob`, `upload`, plus S3b's
  `compiler` and `solidity`) against registry 4.8 (`verified`, `compilation`). Its strongest
  evidence (`sourcify`, `verifiedat`, `abihash`, creation and runtime code hashes) was in no list.
- **Fix.** A combined-signal rule `contract-verification` (registry; 3 of 4 families: verified or
  sourcify, compiler or solidity, abi or code hash, compilation or source file). Sorbet now reads
  registry (strong, 4 families, runner-up files). Compiler words without a verification or source
  word still vote files (unit test), so deploy and source-backup apps don't move. `CLASSIFIER_VERSION`
  3, so every cached result is redone at the next aggregate run.
- **Evidence it is right.** The project's datasets are verified contracts, compilations, source files,
  code and blobs of one contract verification service; registry is what the owner and QA expected.
- **Tuning note.** This is a tuning change made on Sorbet's only project; Sorbet has no held-out
  evaluation. It changes no project on Rabdi or Tiramisu.

## Phase 6 checklist

- [x] Canton Venues resolves to Finance from general evidence, including under a changed name:
  fixtures `market-data-venues` and `market-data-renamed` give finance/market-data (strong); live
  Rabdi project the same.
- [x] Its explanation names quote checks and execution comparisons: the market-data rule's fixed
  summary ("Compares quotes, executions and price gaps across trading venues") with its evidence terms.
- [x] Fairtown resolves to Marketplace: `commodity-auctions` fixture, both entries marketplace (strong).
- [x] Related Kallr datasets add context without changing identities: `trading-calls` fixture, all
  three entries finance/trading-signals, three projects kept.
- [x] No category leaks between a creator's unrelated apps: `creator-unrelated-apps` fixture.
- [x] Generic words alone are not enough: weak wherever found, never a pick on their own (unit test
  "never classifies from generic words alone").
- [x] Historical evidence stays apart: source `historical`, supporting only, shown as "earlier
  records" in the panel; never fires a rule alone (unit test).
- [x] Missing, truncated, malformed, binary and encrypted inputs are handled: `evidence-security`
  tests and `market-data-truncated` fixture; binary and sealed previews are not scanned, and an
  all-opaque project reads as weak Files.
- [x] Deterministic whatever the row order: unit test "gives the same result whatever the record
  order"; cache key covers evidence, baseline and versions.
- [x] Explanations and fixtures exclude sensitive values: terms only (`terms.ts`), no values from
  people or identifier fields (T06 S6-M1); payload keys and column headers give known words only
  (T13 S13-L1, fixed in T11, `evidence-security-final.test.ts`). T13 found no other issue.
- [x] Network isolation, filters and older aggregates work: T07 fallback for decode:v1 aggregates;
  T08 QA PASS, e2e 79/79 on live :3101.
- [x] Benchmarks quantify performance and changes: this file.
- [x] Tests and type checks pass at T11: unit 1143 (116 files), typecheck clean in every package and
  the app, `next build` passes. Not run by T11: Playwright e2e (T08 ran it on 007e571; the T11 rule
  changes no Rabdi or Tiramisu result, and the panel code is unchanged).

## Unresolved cases and next steps

1. **The blind accuracy bar** (≤ 10% wrong) is missed: 22% and 31%. Next: wait for T12's
   independent re-judge; then either measure Unclear only over projects with readable evidence and
   drop the one-value guard (most blind3 misses), checked on a fourth sample.
2. **No-evidence families keep Unclear near the 5% line.** Tiramisu sits at 8/164 (exactly 5%); a few
   new empty projects push it over. 16 `quire` projects on Tiramisu and about 52 id-only projects on
   Rabdi have no purpose words. Counting apps rather than per-wallet copies would fix the count; it
   is a decode grouping change with UI-wide effects and needs the owner.
3. **Opaque payloads read as Files.** Files is the biggest receiver (203 on Rabdi, 33 on Tiramisu),
   and most S3-set misses are here. Next: show "stores opaque data" as its own reason in the panel,
   or keep these Unclear if the owner prefers fewer wrong answers to fewer Unclear.
4. **Words with two meanings** (`match`, `face`, `policy`, `stake`): rules handle the common pairs;
   new cases should become rules, not per-project overrides.
5. **Sorbet coverage:** one seeded project, 56 of 60 written records not decoded. Nothing to judge
   there until written projects decode.
6. **Bench vs live Unclear on Rabdi** (27 vs 24): small and unexplained; worth one comparison of
   the stored decode against a snapshot of the same block.
7. **Rollout:** merging T11 bumps `CLASSIFIER_VERSION` to 3, so the next aggregate run reclassifies
   every project (about +330 ms on Rabdi, once). Owner approval is needed for the merge and the
   indexer restart (ASSESSMENT §5 S5).

## Assumptions and limits

- Judgements are one judge's reading of the terms each project shows (no app documentation). The
  samples were judged by coder2, who also wrote the classifier; blind3 used a guide written first.
  T12 is the independent check.
- The bench copies indexes a few minutes apart per set, so blocks differ slightly between runs
  (one run saw 163 Tiramisu projects instead of 164). The provenance table is the eval-set run.
- No Arkiv node, RPC or SDK was used: all reads are from local snapshot copies.

# S3: contextual classifier benchmark (T05)

Recorded 2026-12-14 by T05 (coder2), after the T06 security fixes (S6-M1, S6-L1), with `pnpm bench:classify --candidate context --source-dir <main checkout>/data --out <scratch dir outside the repo>`. Each index was copied with `sqlite3 .backup` (source opened read-only) and the copies were deleted after the run.

How to read it:
- **Candidate** is `context@1`: the baseline vote, then `classifyContext` on the S2 `ProjectEvidence` (packages/decode/src/context.ts, context-rules.ts), exactly as `decodeAggregates` now runs it. "Harness candidate vs stored decode: 0 mismatches" means the harness reproduces the production decode for every project.
- **Timings** are measured, not estimated: "decode" runs the contextual stage; "baseline alone" is the same decode with `context: false`. "Added" is the whole S2+S3 cost in the aggregate step (evidence gathering, classification, cache), with history warm; across three runs it was 324 to 408 ms on Rabdi. The history read (about 1.1 s on Rabdi) now runs after the aggregate store, at most every 15 minutes, and is shown apart.
- **Peak memory** is the whole benchmark process (baseline and context decodes in one run, harness overhead included): Rabdi 802 MB, against 759 MB at T03 and 791 MB at T04.
- **Evaluation set** results are judged against `eval-set.md`, fixed and committed before any classifier code (ecf7232). Tuning used only the S1 tuning fixtures; the evaluation set and the live transitions below were not used to change weights or rules.

## Tuning fixtures (packages/decode/test/context.test.ts)

| Fixture | Set | Baseline | Context@1 | Expected |
|---|---|---|---|---|
| market-data-venues | tuning | unclear | finance/market-data (strong) | finance/market-data |
| market-data-renamed | tuning | unclear | finance/market-data (strong) | finance/market-data |
| market-data-truncated | tuning | unclear | finance/market-data (strong) | finance (unclear acceptable) |
| market-data-single-kind | tuning | unclear | finance/market-data (strong) | finance (unclear acceptable) |
| venue-booking-negative | tuning | unclear | unclear | not finance |
| commodity-auctions (both entries) | tuning | finance | marketplace (strong) | marketplace |
| trading-calls (creator, two trade owners) | tuning | agents / finance / finance | finance/trading-signals (strong) for all three, identities unchanged | finance/trading-signals |
| creator-unrelated-apps: call log | tuning | agents | unclear (no related evidence) | not finance |
| creator-unrelated-apps: desk | tuning | finance | finance (baseline stands) | finance |
| price-betting | evaluation | finance | betting/price-predictions (strong) | betting |
| mev-receipts | evaluation | finance | finance/mev-analysis (strong) | finance/mev-analysis |

Every fixture case passed on the first run of the rules; no weight was changed to make one pass.

## Findings for S4/S5 review

- **Generic-word demotions.** 31 Rabdi projects go from a category to Unclear, 26 of them Agents. Most are one app's per-owner entries classified only by `model` and `run`, both generic (§4.2); their stage-2 evidence splits between agents (`judge`) and game (`arena`, `match`), so stage 2 keeps Unclear. The two in the evaluation set were judged "agents, Unclear acceptable" beforehand.
- **Weak results worth a look in S5:** a deployment-attestation app (files → identity, weak), a settlement app (files → finance, weak), a mixed-app owner (→ finance/insurance on `policy`, `claimant`, `claim`), and a profile app (identity → finance, weak on `fill`, `usd`).
- **Privacy fix to S2 evidence:** categorical values came from people fields (`author`, `team`, `org`, …) and identifier fields (`judgeId`, `run_id`, …), so first names could reach evidence. Those fields no longer give values; `EVIDENCE_VERSION` is 2.

## tiramisu

- Indexed block: 3204109
- Snapshot: sha256 `6dc614365d5be5b5`, 1354272768 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@1 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 1.1 s, decode 0.2 s (baseline alone 0.1 s; added 65.1 ms), pulse 1.3 s, cost 1.5 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 0 of 28265 live indexed records not decoded yet (outside the catalogue and every classifier)

### tiramisu: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 164 | 164 | 0 |
| Live records | 28265 | 28265 | 0 |
| Classified projects | 46 | 58 | +12 |
| Unclear projects | 118 | 106 | -12 |
| Finance projects | 2 | 7 | +5 |
| Projects changing category |  | 20 |  |
| Previously unclear projects now classified |  | 14 |  |
| Classified projects now unclear |  | 2 |  |
| Incorrect classifications in reviewed sample | 0 | 0 | 0 |
| Classification runtime | 1.8 ms | 68.4 ms | +67 ms |
| Total aggregate runtime | 4.0 s | 4.0 s | +65 ms |
| Peak memory | 345 MB | 345 MB | same run |

### tiramisu: evaluation set

20 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 14 | 16 |
| acceptable | 6 | 4 |
| wrong | 0 | 0 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| t-9626e536d3 | finance/trading-signals | agents: acceptable | finance/trading-signals (moderate): right |
| t-0bd7f273e3 | registry | registry: right | unclear: acceptable |
| t-d71e6b1d6b | health | telemetry: acceptable | health (moderate): right |
| t-d8b5442fc9 | logistics | unclear: acceptable | logistics (moderate): right |

### tiramisu: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 118 | 106 | -12 |
| identity | 10 | 11 | +1 |
| health | 8 | 10 | +2 |
| registry | 7 | 7 | 0 |
| civic | 6 | 6 | 0 |
| agents | 4 | 2 | -2 |
| telemetry | 4 | 3 | -1 |
| finance | 2 | 7 | +5 |
| social | 2 | 3 | +1 |
| game | 1 | 1 | 0 |
| logistics | 1 | 2 | +1 |
| marketplace | 1 | 3 | +2 |
| files | 0 | 3 | +3 |

### tiramisu: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| unclear | files | 3 | 115 |
| agents | finance | 2 | 373 |
| registry | unclear | 2 | 1449 |
| unclear | finance | 2 | 100 |
| unclear | identity | 2 | 14 |
| unclear | marketplace | 2 | 25 |
| unclear | registry | 2 | 89 |
| identity | finance | 1 | 15 |
| telemetry | health | 1 | 7 |
| unclear | health | 1 | 5 |
| unclear | logistics | 1 | 3 |
| unclear | social | 1 | 5 |

## rabdi

- Indexed block: 1935993
- Snapshot: sha256 `45b12ceb19148356`, 1319116800 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@1 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 2.3 s, decode 0.7 s (baseline alone 0.3 s; added 408.3 ms), pulse 0.8 s, cost 0.8 s; history refresh after the store 1.1 s (every 15 min, outside the aggregate step)
- Coverage: 30927 of 161134 live indexed records not decoded yet (outside the catalogue and every classifier)

### rabdi: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 617 | 617 | 0 |
| Live records | 108704 | 108704 | 0 |
| Classified projects | 196 | 223 | +27 |
| Unclear projects | 421 | 394 | -27 |
| Finance projects | 12 | 31 | +19 |
| Projects changing category |  | 108 |  |
| Previously unclear projects now classified |  | 58 |  |
| Classified projects now unclear |  | 31 |  |
| Incorrect classifications in reviewed sample | 1 | 0 | -1 |
| Classification runtime | 5.0 ms | 317.0 ms | +312 ms |
| Total aggregate runtime | 4.2 s | 4.6 s | +408 ms |
| Peak memory | 802 MB | 802 MB | same run |

### rabdi: evaluation set

42 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 30 | 35 |
| acceptable | 11 | 7 |
| wrong | 1 | 0 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| r-2d61dde8ac | agents | agents: right | unclear: acceptable |
| r-8704f3f41c | identity | agents: acceptable | identity (weak): right |
| r-32283f11f7 | agents | agents: right | unclear: acceptable |
| r-aa9838133c | finance/securities | marketplace: acceptable | finance/securities (moderate): right |
| r-3d28fdd609 | files | unclear: acceptable | files (moderate): right |
| r-be5be88859 | game | unclear: acceptable | game (moderate): right |
| r-ee0a42545f | identity | unclear: acceptable | identity (moderate): right |
| r-7ba708f363 | identity | unclear: acceptable | identity (moderate): right |
| r-c6eb57f615 (ref) | betting/price-predictions | finance: wrong | betting/price-predictions (strong): right |

### rabdi: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 421 | 394 | -27 |
| agents | 55 | 19 | -36 |
| social | 54 | 58 | +4 |
| files | 32 | 48 | +16 |
| marketplace | 19 | 23 | +4 |
| finance | 12 | 31 | +19 |
| identity | 9 | 26 | +17 |
| game | 6 | 8 | +2 |
| registry | 5 | 3 | -2 |
| telemetry | 4 | 5 | +1 |
| betting | 0 | 1 | +1 |
| logistics | 0 | 1 | +1 |

### rabdi: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| agents | unclear | 26 | 271 |
| unclear | files | 17 | 933 |
| unclear | finance | 15 | 1817 |
| unclear | identity | 13 | 329 |
| unclear | game | 5 | 50 |
| agents | finance | 4 | 95 |
| agents | identity | 4 | 41 |
| unclear | social | 4 | 13 |
| finance | marketplace | 2 | 224 |
| game | unclear | 2 | 3 |
| unclear | marketplace | 2 | 10 |
| agents | files | 1 | 15 |
| agents | marketplace | 1 | 22 |
| files | finance | 1 | 460 |
| files | identity | 1 | 3492 |
| files | unclear | 1 | 6 |
| finance | betting | 1 | 611 |
| finance | unclear | 1 | 4 |
| game | finance | 1 | 134 |
| identity | finance | 1 | 39 |
| marketplace | finance | 1 | 2 |
| registry | files | 1 | 39 |
| registry | unclear | 1 | 32 |
| unclear | logistics | 1 | 3 |
| unclear | telemetry | 1 | 6 |

## sorbet

- Indexed block: 2048488
- Snapshot: sha256 `4ef3de3eace20c35`, 70451200 bytes; seed profile sha256 `265824cec6353b20`
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@1 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 0.0 s, decode 0.0 s (baseline alone 0.0 s; added -2.9 ms), pulse 0.0 s, cost 0.0 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 55 of 60 live indexed records not decoded yet (outside the catalogue and every classifier)
- Coverage: genesis-seeded datasets come from the seed profile (field names and top values), with no payload previews in the index

### sorbet: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 1 | 1 | 0 |
| Live records | 15712096 | 15712096 | 0 |
| Classified projects | 1 | 1 | 0 |
| Unclear projects | 0 | 0 | 0 |
| Finance projects | 0 | 0 | 0 |
| Projects changing category |  | 0 |  |
| Previously unclear projects now classified |  | 0 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | n/a | n/a | S5 |
| Classification runtime | 0.1 ms | 0.6 ms | +1 ms |
| Total aggregate runtime | 0.1 s | 0.1 s | -3 ms |
| Peak memory | 187 MB | 187 MB | same run |

### sorbet: written projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 0 | 0 | 0 |
| Live records | 0 | 0 | 0 |
| Classified projects | 0 | 0 | 0 |
| Unclear projects | 0 | 0 | 0 |
| Finance projects | 0 | 0 | 0 |
| Projects changing category |  | 0 |  |
| Previously unclear projects now classified |  | 0 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | n/a | n/a | S5 |

### sorbet: genesis-seeded projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 1 | 1 | 0 |
| Live records | 15712096 | 15712096 | 0 |
| Classified projects | 1 | 1 | 0 |
| Unclear projects | 0 | 0 | 0 |
| Finance projects | 0 | 0 | 0 |
| Projects changing category |  | 0 |  |
| Previously unclear projects now classified |  | 0 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | n/a | n/a | S5 |

### sorbet: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| registry | 1 | 1 | 0 |

### sorbet: category transitions

No project changes category.

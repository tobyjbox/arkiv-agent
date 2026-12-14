<!-- Raw harness output for T11 (S5a), 2026-12-14, CLASSIFIER_VERSION 3 and EVIDENCE_VERSION 4 on docs/classification-s5, evaluation set eval-set.json (S3 judgments). Summary and the other sets: final.md. -->

# Classification benchmark

## rabdi

- Indexed block: 1939241
- Snapshot: sha256 `caad28c38d549ede`, 1319755776 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@3 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 2.4 s, decode 0.7 s (baseline alone 0.3 s; added 380.9 ms), pulse 0.8 s, cost 0.8 s; history refresh after the store 1.3 s (every 15 min, outside the aggregate step)
- Coverage: 30927 of 161135 live indexed records not decoded yet (outside the catalogue and every classifier)

### rabdi: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 617 | 617 | 0 |
| Live records | 108705 | 108705 | 0 |
| Classified projects | 196 | 590 | +394 |
| Unclear projects | 421 | 27 | -394 |
| Finance projects | 12 | 55 | +43 |
| Projects changing category |  | 417 |  |
| Previously unclear projects now classified |  | 394 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | 1 | 8 | +7 |
| Classification runtime | 4.4 ms | 351.6 ms | +347 ms |
| Total aggregate runtime | 4.3 s | 4.7 s | +381 ms |
| Peak memory | 772 MB | 772 MB | same run |

### rabdi: evaluation set

42 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 30 | 31 |
| acceptable | 11 | 3 |
| wrong | 1 | 8 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| r-8704f3f41c | identity | agents: acceptable | identity (moderate): right |
| r-919779cbb4 | agents | files: acceptable | agents (weak): right |
| r-aa9838133c | finance/securities | marketplace: acceptable | finance/securities (moderate): right |
| r-4667789033 | unclear | unclear: right | files (weak): wrong |
| r-3d28fdd609 | files | unclear: acceptable | files (moderate): right |
| r-be5be88859 | game | unclear: acceptable | game (moderate): right |
| r-635d787837 | unclear | unclear: right | files (weak): wrong |
| r-89dbeb9dd7 | unclear | unclear: right | files (weak): wrong |
| r-5ae817711b | unclear | unclear: right | files (weak): wrong |
| r-6bc4d89dc6 | unclear | unclear: right | files (weak): wrong |
| r-c07c651f33 | test | unclear: acceptable | agents (weak): wrong |
| r-adfe573385 | unclear | unclear: right | files (weak): wrong |
| r-ac2051b692 | unclear | unclear: right | registry (moderate): acceptable |
| r-045630155f | files | unclear: acceptable | files (moderate): right |
| r-8b0be2786c | unclear | unclear: right | files (weak): wrong |
| r-2ff31959d1 | social | unclear: acceptable | social (weak): right |
| r-ee0a42545f | identity | unclear: acceptable | identity (weak): right |
| r-7ba708f363 | identity | unclear: acceptable | identity (moderate): right |
| r-e455d7992a | unclear | unclear: right | agents (weak): acceptable |
| r-c6eb57f615 (ref) | betting/price-predictions | finance: wrong | betting/price-predictions (strong): right |

### rabdi: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 421 | 27 | -394 |
| agents | 55 | 83 | +28 |
| social | 54 | 71 | +17 |
| files | 32 | 203 | +171 |
| marketplace | 19 | 46 | +27 |
| finance | 12 | 55 | +43 |
| identity | 9 | 44 | +35 |
| game | 6 | 19 | +13 |
| registry | 5 | 28 | +23 |
| telemetry | 4 | 29 | +25 |
| betting | 0 | 3 | +3 |
| civic | 0 | 4 | +4 |
| health | 0 | 1 | +1 |
| logistics | 0 | 4 | +4 |

### rabdi: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| unclear | files | 171 | 8160 |
| unclear | agents | 40 | 286 |
| unclear | finance | 38 | 7286 |
| unclear | identity | 31 | 593 |
| unclear | marketplace | 25 | 292 |
| unclear | telemetry | 25 | 902 |
| unclear | registry | 23 | 14470 |
| unclear | social | 17 | 35942 |
| unclear | game | 13 | 141 |
| agents | finance | 4 | 95 |
| agents | identity | 4 | 41 |
| unclear | civic | 4 | 18 |
| unclear | logistics | 4 | 7 |
| agents | game | 3 | 24 |
| finance | marketplace | 2 | 224 |
| game | finance | 2 | 137 |
| unclear | betting | 2 | 22 |
| agents | files | 1 | 15 |
| agents | marketplace | 1 | 22 |
| files | agents | 1 | 52 |
| files | finance | 1 | 460 |
| finance | betting | 1 | 611 |
| game | registry | 1 | 0 |
| marketplace | finance | 1 | 2 |
| registry | files | 1 | 39 |
| unclear | health | 1 | 0 |

## tiramisu

- Indexed block: 3207366
- Snapshot: sha256 `adfbcacc624161a8`, 1354272768 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@3 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 1.0 s, decode 0.1 s (baseline alone 0.1 s; added 64.4 ms), pulse 1.3 s, cost 1.4 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 0 of 28165 live indexed records not decoded yet (outside the catalogue and every classifier)

### tiramisu: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 164 | 164 | 0 |
| Live records | 28165 | 28165 | 0 |
| Classified projects | 46 | 156 | +110 |
| Unclear projects | 118 | 8 | -110 |
| Finance projects | 2 | 14 | +12 |
| Projects changing category |  | 115 |  |
| Previously unclear projects now classified |  | 110 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | 0 | 2 | +2 |
| Classification runtime | 1.4 ms | 63.8 ms | +62 ms |
| Total aggregate runtime | 3.7 s | 3.8 s | +64 ms |
| Peak memory | 347 MB | 347 MB | same run |

### tiramisu: evaluation set

20 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 14 | 15 |
| acceptable | 6 | 3 |
| wrong | 0 | 2 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| t-9626e536d3 | finance/trading-signals | agents: acceptable | finance/trading-signals (moderate): right |
| t-d71e6b1d6b | health | telemetry: acceptable | health (moderate): right |
| t-7d1808d1c8 | registry | unclear: acceptable | registry (weak): right |
| t-8ffb633f01 | finance/market-data | unclear: acceptable | finance (moderate): right |
| t-a23322b7f1 | unclear | unclear: right | identity (weak): wrong |
| t-e792d5b216 | unclear | unclear: right | files (weak): wrong |
| t-4038d5d04b | unclear | unclear: right | files (weak): acceptable |
| t-9073e083c7 | unclear | unclear: right | finance (weak): acceptable |
| t-d8b5442fc9 | logistics | unclear: acceptable | logistics (moderate): right |

### tiramisu: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 118 | 8 | -110 |
| identity | 10 | 23 | +13 |
| health | 8 | 14 | +6 |
| registry | 7 | 23 | +16 |
| civic | 6 | 21 | +15 |
| agents | 4 | 4 | 0 |
| telemetry | 4 | 6 | +2 |
| finance | 2 | 14 | +12 |
| social | 2 | 7 | +5 |
| game | 1 | 2 | +1 |
| logistics | 1 | 4 | +3 |
| marketplace | 1 | 5 | +4 |
| files | 0 | 33 | +33 |

### tiramisu: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| unclear | files | 33 | 490 |
| unclear | registry | 17 | 474 |
| unclear | civic | 15 | 2131 |
| unclear | identity | 14 | 563 |
| unclear | finance | 9 | 228 |
| unclear | social | 5 | 35 |
| unclear | health | 4 | 18 |
| unclear | marketplace | 4 | 148 |
| unclear | logistics | 3 | 11 |
| unclear | telemetry | 3 | 87 |
| agents | finance | 2 | 373 |
| unclear | agents | 2 | 73 |
| identity | finance | 1 | 15 |
| registry | health | 1 | 1439 |
| telemetry | health | 1 | 7 |
| unclear | game | 1 | 3 |

## sorbet

- Indexed block: 2051740
- Snapshot: sha256 `eddd1be00b4c55a4`, 70598656 bytes; seed profile sha256 `265824cec6353b20`
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@3 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 0.0 s, decode 0.0 s (baseline alone 0.0 s; added -1.3 ms), pulse 0.0 s, cost 0.0 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 56 of 60 live indexed records not decoded yet (outside the catalogue and every classifier)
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
| Total aggregate runtime | 0.1 s | 0.1 s | -1 ms |
| Peak memory | 186 MB | 186 MB | same run |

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

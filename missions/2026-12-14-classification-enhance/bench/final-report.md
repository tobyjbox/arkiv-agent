<!-- Raw harness output for T14, 2026-12-14, CLASSIFIER_VERSION 4 and EVIDENCE_VERSION 5 on feat/classification-patterns, evaluation set eval-set.json (S3 judgments). Summary and the other sets: final.md. -->

# Classification benchmark

## rabdi

- Indexed block: 1940556
- Snapshot: sha256 `68e7172d8ac05027`, 1319755776 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@4 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 2.4 s, decode 0.7 s (baseline alone 0.3 s; added 353.3 ms), pulse 0.8 s, cost 0.8 s; history refresh after the store 1.3 s (every 15 min, outside the aggregate step)
- Coverage: 30927 of 161138 live indexed records not decoded yet (outside the catalogue and every classifier)

### rabdi: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 617 | 617 | 0 |
| Live records | 108708 | 108708 | 0 |
| Classified projects | 196 | 530 | +334 |
| Unclear projects | 421 | 87 | -334 |
| Finance projects | 12 | 61 | +49 |
| Projects changing category |  | 363 |  |
| Previously unclear projects now classified |  | 334 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | 1 | 1 | 0 |
| Classification runtime | 5.0 ms | 340.1 ms | +335 ms |
| Total aggregate runtime | 4.4 s | 4.7 s | +353 ms |
| Peak memory | 822 MB | 822 MB | same run |

### rabdi: evaluation set

42 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 30 | 37 |
| acceptable | 11 | 4 |
| wrong | 1 | 1 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| r-8704f3f41c | identity | agents: acceptable | identity (moderate): right |
| r-919779cbb4 | agents | files: acceptable | agents/judging (strong): right |
| r-aa9838133c | finance/securities | marketplace: acceptable | finance/securities (moderate): right |
| r-3d28fdd609 | files | unclear: acceptable | files (moderate): right |
| r-be5be88859 | game | unclear: acceptable | game (moderate): right |
| r-6bc4d89dc6 | unclear | unclear: right | telemetry (weak): acceptable |
| r-c07c651f33 | test | unclear: acceptable | agents (weak): wrong |
| r-ac2051b692 | unclear | unclear: right | registry (moderate): acceptable |
| r-045630155f | files | unclear: acceptable | files (moderate): right |
| r-2ff31959d1 | social | unclear: acceptable | social (weak): right |
| r-ee0a42545f | identity | unclear: acceptable | identity (weak): right |
| r-7ba708f363 | identity | unclear: acceptable | identity (moderate): right |
| r-e455d7992a | unclear | unclear: right | agents (moderate): acceptable |
| r-c6eb57f615 (ref) | betting/price-predictions | finance: wrong | betting/price-predictions (strong): right |

### rabdi: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 421 | 87 | -334 |
| agents | 55 | 98 | +43 |
| social | 54 | 80 | +26 |
| files | 32 | 108 | +76 |
| marketplace | 19 | 43 | +24 |
| finance | 12 | 61 | +49 |
| identity | 9 | 52 | +43 |
| game | 6 | 12 | +6 |
| registry | 5 | 29 | +24 |
| telemetry | 4 | 34 | +30 |
| betting | 0 | 3 | +3 |
| civic | 0 | 4 | +4 |
| health | 0 | 2 | +2 |
| logistics | 0 | 4 | +4 |

### rabdi: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| unclear | files | 79 | 7133 |
| unclear | agents | 51 | 357 |
| unclear | finance | 42 | 7258 |
| unclear | identity | 39 | 576 |
| unclear | telemetry | 30 | 1221 |
| unclear | social | 27 | 36219 |
| unclear | registry | 24 | 41694 |
| unclear | marketplace | 23 | 239 |
| unclear | game | 7 | 83 |
| agents | finance | 4 | 95 |
| agents | identity | 4 | 41 |
| files | agents | 4 | 351 |
| unclear | civic | 4 | 18 |
| unclear | logistics | 4 | 7 |
| agents | game | 3 | 24 |
| finance | marketplace | 2 | 224 |
| game | finance | 2 | 137 |
| marketplace | finance | 2 | 289 |
| unclear | betting | 2 | 22 |
| unclear | health | 2 | 0 |
| agents | files | 1 | 15 |
| agents | marketplace | 1 | 22 |
| files | finance | 1 | 460 |
| finance | betting | 1 | 611 |
| game | agents | 1 | 218 |
| game | registry | 1 | 0 |
| registry | files | 1 | 39 |
| social | finance | 1 | 78 |

## tiramisu

- Indexed block: 3208680
- Snapshot: sha256 `fa273ae8b007bc5b`, 1354272768 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@4 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 1.2 s, decode 0.2 s (baseline alone 0.1 s; added 78.1 ms), pulse 1.5 s, cost 1.5 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 0 of 28161 live indexed records not decoded yet (outside the catalogue and every classifier)

### tiramisu: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 163 | 163 | 0 |
| Live records | 28161 | 28161 | 0 |
| Classified projects | 46 | 137 | +91 |
| Unclear projects | 117 | 26 | -91 |
| Finance projects | 2 | 18 | +16 |
| Projects changing category |  | 99 |  |
| Previously unclear projects now classified |  | 92 |  |
| Classified projects now unclear |  | 1 |  |
| Incorrect classifications in reviewed sample | 0 | 2 | +2 |
| Classification runtime | 1.8 ms | 72.8 ms | +71 ms |
| Total aggregate runtime | 4.4 s | 4.4 s | +78 ms |
| Peak memory | 337 MB | 337 MB | same run |

### tiramisu: evaluation set

20 projects judged. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).

| Outcome | Baseline | Candidate |
| --- | ---: | ---: |
| right | 14 | 14 |
| acceptable | 6 | 4 |
| wrong | 0 | 2 |

| Handle | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| t-9626e536d3 | finance/trading-signals | agents: acceptable | finance/trading-signals (moderate): right |
| t-0bd7f273e3 | registry | registry: right | unclear: acceptable |
| t-d71e6b1d6b | health | telemetry: acceptable | health (moderate): right |
| t-7d1808d1c8 | registry | unclear: acceptable | registry (weak): right |
| t-8ffb633f01 | finance/market-data | unclear: acceptable | finance (moderate): right |
| t-a23322b7f1 | unclear | unclear: right | identity (weak): wrong |
| t-3c4a96eb8c | unclear | unclear: right | finance (weak): wrong |
| t-4038d5d04b | unclear | unclear: right | files (weak): acceptable |
| t-9073e083c7 | unclear | unclear: right | finance (weak): acceptable |
| t-d8b5442fc9 | logistics | unclear: acceptable | logistics (moderate): right |

### tiramisu: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 117 | 26 | -91 |
| identity | 10 | 22 | +12 |
| health | 8 | 14 | +6 |
| registry | 7 | 23 | +16 |
| civic | 6 | 21 | +15 |
| agents | 4 | 3 | -1 |
| telemetry | 4 | 5 | +1 |
| finance | 2 | 18 | +16 |
| social | 2 | 7 | +5 |
| game | 1 | 2 | +1 |
| logistics | 1 | 4 | +3 |
| marketplace | 1 | 4 | +3 |
| files | 0 | 14 | +14 |

### tiramisu: category transitions

| From | To | Projects | Live records |
| --- | --- | ---: | ---: |
| unclear | registry | 18 | 486 |
| unclear | civic | 15 | 2131 |
| unclear | files | 14 | 362 |
| unclear | identity | 13 | 551 |
| unclear | finance | 12 | 296 |
| unclear | social | 5 | 35 |
| unclear | health | 4 | 18 |
| agents | finance | 3 | 438 |
| unclear | logistics | 3 | 11 |
| unclear | marketplace | 3 | 138 |
| unclear | agents | 2 | 73 |
| unclear | telemetry | 2 | 86 |
| identity | finance | 1 | 15 |
| registry | health | 1 | 1439 |
| registry | unclear | 1 | 10 |
| telemetry | health | 1 | 7 |
| unclear | game | 1 | 3 |

## sorbet

- Indexed block: 2053055
- Snapshot: sha256 `d65f001869970c20`, 70647808 bytes; seed profile sha256 `265824cec6353b20`
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `context@4 (S3: baseline vote, then classifyContext on ProjectEvidence)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Sampling (candidate): vocabulary: as baseline, plus the stage-2 vocabulary (context-rules.ts); evidence: ProjectEvidence as the evidence probe gathers it (S2 bounds); history: the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)
- Harness candidate vs stored decode: 0 mismatches
- Timings: catalogue 0.1 s, decode 0.0 s (baseline alone 0.0 s; added -2.7 ms), pulse 0.0 s, cost 0.0 s; history refresh after the store 0.0 s (every 15 min, outside the aggregate step)
- Coverage: 57 of 60 live indexed records not decoded yet (outside the catalogue and every classifier)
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
| Classification runtime | 0.1 ms | 0.7 ms | +1 ms |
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

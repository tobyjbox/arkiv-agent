# Baseline: classification benchmark (S1b)

Recorded 2026-12-14 by T03 with `pnpm bench:classify --source-dir <main checkout>/data --out <scratch dir outside the repo>`
(harness `packages/indexer/src/classify-bench.ts` on `feat/classify-bench`). Each index was copied with `sqlite3 .backup`
(source opened read-only) and the copies were deleted after the run.

Notes for reading it:
- Candidate = baseline here, so every difference in category is 0 by construction. Later stages register their classifier and pass `--candidate <name>`.
- "Harness baseline vs stored decode: 0 mismatches": the harness groups projects as `assembleDecode` does, and its baseline gives the same purpose as the production decode for every project.
- Classification runtime is the classifier alone over all projects. Its baseline-vs-candidate difference here (a few ms) is run-to-run noise (JIT warm-up on the second pass), not a cost.
- Total aggregate runtime is the production path on the snapshot: catalogue build plus the decode, pulse and cost aggregates. The candidate figure is an estimate (its classify time swapped in) until S5 runs it inside decode.
- Peak memory is the whole benchmark child process (one per network), harness overhead included.
- Reproduces the assessment figures: Rabdi 617 projects, 421 Unclear, 12 Finance.

## tiramisu

- Indexed block: 3203181
- Snapshot: sha256 `8e410bb9a5cfd3ca`, 1354272768 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `baseline (purpose.ts word vote)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Harness baseline vs stored decode: 0 mismatches
- Timings: catalogue 1.1 s, decode 0.1 s, pulse 1.3 s, cost 1.4 s
- Coverage: 0 of 28266 live indexed records not decoded yet (outside the catalogue and every classifier)

### tiramisu: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 164 | 164 | 0 |
| Live records | 28266 | 28266 | 0 |
| Classified projects | 46 | 46 | 0 |
| Unclear projects | 118 | 118 | 0 |
| Finance projects | 2 | 2 | 0 |
| Projects changing category |  | 0 |  |
| Previously unclear projects now classified |  | 0 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | n/a | n/a | S5 |
| Classification runtime | 1.5 ms | 1.1 ms | 0 ms |
| Total aggregate runtime | 3.9 s | 3.9 s (est.) | 0 ms |
| Peak memory | 330 MB | 330 MB | same run |

### tiramisu: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 118 | 118 | 0 |
| identity | 10 | 10 | 0 |
| health | 8 | 8 | 0 |
| registry | 7 | 7 | 0 |
| civic | 6 | 6 | 0 |
| agents | 4 | 4 | 0 |
| telemetry | 4 | 4 | 0 |
| finance | 2 | 2 | 0 |
| social | 2 | 2 | 0 |
| game | 1 | 1 | 0 |
| logistics | 1 | 1 | 0 |
| marketplace | 1 | 1 | 0 |

### tiramisu: category transitions

No project changes category.

## rabdi

- Indexed block: 1935066
- Snapshot: sha256 `5b49f241db4e136e`, 1319116800 bytes
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `baseline (purpose.ts word vote)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Harness baseline vs stored decode: 0 mismatches
- Timings: catalogue 2.1 s, decode 0.3 s, pulse 0.7 s, cost 0.7 s
- Coverage: 30927 of 161134 live indexed records not decoded yet (outside the catalogue and every classifier)

### rabdi: all projects

| Metric | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| Total projects | 617 | 617 | 0 |
| Live records | 108704 | 108704 | 0 |
| Classified projects | 196 | 196 | 0 |
| Unclear projects | 421 | 421 | 0 |
| Finance projects | 12 | 12 | 0 |
| Projects changing category |  | 0 |  |
| Previously unclear projects now classified |  | 0 |  |
| Classified projects now unclear |  | 0 |  |
| Incorrect classifications in reviewed sample | n/a | n/a | S5 |
| Classification runtime | 5.8 ms | 3.6 ms | -2 ms |
| Total aggregate runtime | 3.9 s | 3.9 s (est.) | -2 ms |
| Peak memory | 759 MB | 759 MB | same run |

### rabdi: archetypes

| Archetype | Baseline | Candidate | Difference |
| --- | ---: | ---: | ---: |
| unclear | 421 | 421 | 0 |
| agents | 55 | 55 | 0 |
| social | 54 | 54 | 0 |
| files | 32 | 32 | 0 |
| marketplace | 19 | 19 | 0 |
| finance | 12 | 12 | 0 |
| identity | 9 | 9 | 0 |
| game | 6 | 6 | 0 |
| registry | 5 | 5 | 0 |
| telemetry | 4 | 4 | 0 |

### rabdi: category transitions

No project changes category.

## sorbet

- Indexed block: 2047558
- Snapshot: sha256 `c5aa5aebf91921a4`, 70410240 bytes; seed profile sha256 `265824cec6353b20`
- Classifiers: baseline `baseline (purpose.ts word vote)`, candidate `baseline (purpose.ts word vote)`
- Sampling (baseline): vocabulary: label (label projects), discriminator value, field names; previews: none; categoricalValues: none; history: none
- Harness baseline vs stored decode: 0 mismatches
- Timings: catalogue 0.0 s, decode 0.0 s, pulse 0.0 s, cost 0.0 s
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
| Classification runtime | 0.1 ms | 0.1 ms | 0 ms |
| Total aggregate runtime | 0.1 s | 0.1 s (est.) | 0 ms |
| Peak memory | 177 MB | 177 MB | same run |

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

# Followups T01: fixes for the T15 misses

Recorded 2026-12-14 by coder2 on `feat/classification-patterns-2` (main with T14, plus this task).
`CLASSIFIER_VERSION` 5, `EVIDENCE_VERSION` 6. Same method as `_done/2026-12-14-classification-enhance/bench/final.md`:
`classify-bench.ts --candidate context` on read-only snapshot copies (`sqlite3 .backup` of `file:...?mode=ro`)
of every network, once per evaluation set; 0 mismatches against the stored decode on every run.
"Live" is main (T14) on the same data. Category changes compare live and T01 on one snapshot taken at
17:24Z (Rabdi Unclear 87 live, 83 T01); the bench ran later on newer blocks (84).

## What changed

| Change | Why (T15 pattern) |
| --- | --- |
| Rule `site-monitoring` (telemetry / monitoring): observed, monitor, probe or watcher; status, change or alert; site, domain, script or url | 1: sites watched for changes read as finance on the watched sites' names |
| Words: agents `capability`, `episode`, `verdict`; civic `relief`, `pledge`, `urgency`, `shelter`, `flood`, `disaster`; logistics `dispatch`, `dispatched`, `driver`, `warehouse`, `delivery`, `delivered`; social `clip`; marketplace `landlord` | 2 and 4: purpose words left Unclear or read as another domain |
| Rule `creator-content` (marketplace): clip or video; licence, sponsor or campaign; price, budget or payout; creator or artist | 2: licensed or sponsored creator clips |
| `sha` and `swarm` are reference words: strong, but 1 point | 3: Files without file evidence. Any domain word now outweighs them; alone they still name Files |
| Rule `expense-receipts` (finance / expenses): receipt or invoice; spend or cost; digest, period, signer or team | 3: a team's spend receipts read as files on `sha`/`swarm` |

Making `sha`/`swarm` generic was tried first and rejected: 17 Rabdi apps went from Files to Unclear (Unclear 99, above live).

## Results

| Network | Unclear live | Unclear T01 (bench) | Changing category vs live (one snapshot) | Classification runtime added |
| --- | ---: | ---: | ---: | ---: |
| Rabdi | 87 / 617 (14.1%) | **84 / 617 (13.6%)** | 58 | +339 to +471 ms aggregate (7 runs; budget 1.5 s) |
| Tiramisu | 26 / 163 (16.0%) | **26 / 163 (16.0%)** | 4 | +68 to +78 ms aggregate |
| Sorbet | 0 / 1 | 0 / 1 (registry, unchanged) | 0 | ~0 |

Wrong answers per evaluation set (rabdi + tiramisu; live = T14's recorded numbers):

| Set | Live wrong | T01 right / acceptable / wrong | Blind for T01? |
| --- | ---: | --- | --- |
| blind3 | 7 | 30 / 7 / **7** | no (seen in T14) |
| blind45 | 7 | 33 / 6 / **6** | no |
| eval-set-s3b | 3 | 53 / 6 / **3** | no |
| eval-set | 3 | 50 / 9 / **3** | no |
| fresh40 | 7 | 28 / 4 / **8** | no |
| t12-judgements | 4 | 42 / 15 / **3** | no (tuning) |
| t15-judgements | 12 | 48 / 10 / **2** | no (tuning now) |

**fresh40 +1, judges disagree.** Two copies of the team spend-receipts app (r-54d571c3d5, r-c62329e345): the
fresh40 judge expected social (marketplace, files acceptable), T15's judge expected registry (finance
acceptable) for another copy (r-db2d3345ed). Live answered files (acceptable to fresh40, wrong to T15); T01
answers finance/expenses (acceptable to T15, wrong to fresh40). No answer satisfies both. r-7982effd82 moved
from wrong (files) to right (agents). r-dac7289de2 stays wrong (fresh40: finance; T01 telemetry/monitoring),
the same family T15's judge called telemetry.

**Still wrong on T15:** r-f7b1074806 (street reports with bounties, expected civic; got marketplace weak: only
`report`, `bounty`, `escrow`), r-0a062e3864 (lead-search runs, expected agents; now Unclear instead of files).

## Gate

Unit 117 files, 1159 tests; `tsc --noEmit` per package clean; `next build` passes. New tests:
`packages/decode/test/context-followups.test.ts`. Indexes read only through snapshot copies; services untouched;
no new dependencies.

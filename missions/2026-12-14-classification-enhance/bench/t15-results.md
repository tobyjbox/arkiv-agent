# T15: fresh blind check of the T14 classifier

New judge (QA3), new sample: 40 rabdi + 20 tiramisu drawn from **all** projects by
sha256(`classification-enhance/t15-fresh/2026-12-14`|id) with `packages/indexer/src/fresh-sample.ts`,
excluding fresh40, blind45, blind3, t12-judgements and both eval sets (overlap checked: 0).
Judged from evidence only per `judging-guide.md`, committed in 4e371c9 **before** any classifier output.
Then `fresh-compare.ts` ran T14's default decode (as live) on read-only snapshot copies
(`sqlite3 .backup` of `file:...?mode=ro`; sha256 in `t15-results.json`, re-verified after the run).
The evidence files themselves stay outside git: they hold raw terms, some of them person names.

## Result

| Network | n | right | acceptable | wrong | right+acceptable | Unclear given | Unclear expected |
|---|---|---|---|---|---|---|---|
| rabdi | 40 | 28 | 2 | 10 | 75% | 5 (12.5%) | 2 |
| tiramisu | 20 | 12 | 6 | 2 | 90% | 0 | 0 |
| **all** | 60 | 40 | 8 | 12 | 80% | 5 (8.3%) | 2 |

By strength (rabdi / tiramisu; "rule" = no strength word, incl. Unclear):

| Strength | right | acceptable | wrong |
|---|---|---|---|
| strong | 1 / 0 | 0 / 0 | 0 / 0 |
| moderate | 10 / 6 | 0 / 5 | 2 / 0 |
| weak | 6 / 2 | 1 / 1 | 5 / 1 |
| rule / unclear | 11 / 4 | 1 / 0 | 3 / 1 |

Weak is the soft spot: 6 of 15 weak answers are wrong (40%) vs 2 of 23 moderate (9%).

## Wrong answers (12)

| Handle | Expected (acceptable) | Got | Evidence in plain words |
|---|---|---|---|
| r-111b4ca4a1 | marketplace (social, finance) | identity weak | sponsor campaigns paying creators for attention on clips |
| r-f885629d25 | agents (finance, logistics) | marketplace weak | task checkpoints with capabilities, operations, delivery |
| r-db2d3345ed | registry (finance) | files weak | team spend receipts and digests; readable previews |
| r-b8503d927b | marketplace (social) | unclear | licensed creator clips with prices |
| r-3a642e8cec | agents (game) | unclear | worker episodes and missions with pass/fail verdicts |
| r-e4ec9c3676 | agents (game) | unclear | same evidence as r-3a642e8cec |
| r-f7b1074806 | civic (registry, finance) | marketplace weak | street reports with bounties and escrow |
| r-0a062e3864 | agents (marketplace, registry) | files moderate | lead/search runs with capabilities and credits; no file evidence |
| r-8e796daad8 | telemetry | finance moderate | site status changes observed (site names are DeFi apps) |
| r-8cc55c1ecf | telemetry (registry) | finance weak | observations of dapp domains/scripts (telemetry is the alternative) |
| t-473dd11119 | civic (logistics) | telemetry | relief camp needs and pledges by district |
| t-b1d628a25e | logistics (civic, registry) | marketplace weak | grain dispatch to shops, discrepancy reports |

## Patterns

1. **Monitoring of DeFi sites goes to finance** (2): the observed site names outweigh observed/status/observation.
   The guide says monitoring is telemetry; T14's purpose words don't cover it when the subject words are finance.
2. **Unclear with clear purpose words** (3 of 5 Unclear): episodes/missions/verdicts and licensed clips
   with prices are specific purpose words; rule 2 says these should not be Unclear.
3. **Files without file evidence** (2): r-0a062e3864 has no file, blob, opaque or media evidence
   (just `swarm`/`snapshot`/`sha`?); r-db2d3345ed has readable previews and a `swarm` field. T14's
   corroboration rule may still let `swarm`/`sha` through.
4. Shops/dispatch → marketplace (2) and other one-offs.
5. Acceptable-not-expected on tiramisu is mostly registry↔files for repos and saved contracts.

## Caveats

One judge, 60 projects; categories with a neighbour reading are judgement calls. The `swarm` reading
in pattern 3 is inferred from the evidence, not from the classifier code.

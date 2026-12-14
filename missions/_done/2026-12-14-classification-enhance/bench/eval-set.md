# S3 evaluation set (fixed before tuning)

Fixed on 2026-12-14 by T05 (coder2), committed before any `classifyContext` code or tuning existed. The contextual classifier may be tuned only on the S1 tuning fixtures (`packages/decode/test/fixtures/classification`, `set: tuning`); these projects measure it and must not shape weights or rules. The machine-readable copy is `eval-set.json`; the harness scores the `context` candidate against it.

## How it was drawn

- `pnpm bench:classify --network rabdi,tiramisu --eval-sample` on `sqlite3 .backup` snapshots (Rabdi block 1,935,555; Tiramisu block 3,203,677). Selection code: `packages/indexer/src/classify-bench-eval.ts`.
- Strata are the baseline archetypes. Seats per stratum follow the square root of its size (D'Hondt), so Unclear can't take every seat and small archetypes still get one. Within a stratum, projects are taken in order of `sha256(seed | project id)`, seed `classification-enhance/s3-eval/2026-12-14`.
- 40 Rabdi and 20 Tiramisu projects, plus the two Rabdi reference cases the assessment puts in the evaluation set (price betting, MEV receipts), added by dataset name and marked `reference`.
- Projects are named by a handle, `sha256(seed | network | id)`; no labels, wallets or dataset names are stored. The evidence column is my own short paraphrase of the structural terms (fields, categorical values, payload keys) the S2 evidence holds; no values that could identify a person.
- 55 of 62 are expected to be something other than Finance.

## Judging rule

`expected` is what a careful reader would call the project from its structure. `acceptable` lists other answers that are defensible on the same evidence (Unclear is acceptable where the evidence is thin). A result outside both is an error. Expected Unclear means no category is defensible yet; any other answer there is an error.

| Handle | Network | Baseline | Expected | Acceptable | Evidence |
|---|---|---|---|---|---|
| r-fbfe9cb716 | rabdi | agents | agents | none | agent, job, rater fields on a rating schema |
| r-6796fffb08 | rabdi | agents | agents | marketplace | agent, job, rater, task; receipt, review and dispute kinds |
| r-2d61dde8ac | rabdi | agents | agents | unclear | judging pipeline: judge, panel, scored, provider, step |
| r-8704f3f41c | rabdi | agents | identity | agents, marketplace, unclear | licence, revoked, face, payment, provider: likeness consent receipts |
| r-32283f11f7 | rabdi | agents | agents | unclear | judging pipeline: judge, panel, scored, provider, step |
| r-e2866883b9 | rabdi | files | files | registry | manifest, release, merkle, blob, uploaded |
| r-1acb113c9c | rabdi | files | files | registry | file, release, sha, publisher, swarm; html/js manifest keys |
| r-919779cbb4 | rabdi | files | agents | files, unclear | judging pipeline plus transcript files: judge, panel, scored, mime |
| r-2b683eb6c8 | rabdi | files | files | agents | checkpoint, context, storage, byte, sha, compression |
| r-dad6a01a73 | rabdi | finance | finance/securities | finance | maker, taker, side, fill; coupon, maturity, dvp, issuer |
| r-182d16122c | rabdi | finance | finance | unclear | swap, hook, delta; historical bps, fee, lp, sim |
| r-6572ded569 | rabdi | game | game | none | player, world, outcome, theme; games and scores kinds |
| r-d90be748f1 | rabdi | identity | identity | registry, social | nullifier, merkle, verifier, issuer, proof; review values |
| r-4dfd0ef4f6 | rabdi | identity | agents | game, unclear, identity | character, memory, trait, habit payload keys: an AI companion |
| r-14c99f810d | rabdi | marketplace | marketplace | finance | merchant, shop, purchase, points, campaign |
| r-a95dbee1f5 | rabdi | marketplace | marketplace | registry | listing, purchase, payout, application, available/sold values |
| r-aa9838133c | rabdi | marketplace | finance/securities | marketplace | face, due, discount, bps, seller: receivables listing |
| r-60c92289e1 | rabdi | registry | registry | files | checksum, license, revision, author, category |
| r-cce26a3705 | rabdi | social | social | none | channel subscriptions; historical video, liked, comment |
| r-dfbc417fea | rabdi | social | social | none | channel subscriptions; historical video, liked, comment |
| r-a63c335b08 | rabdi | social | social | none | channel subscriptions; historical video, liked |
| r-333ab3f55d | rabdi | social | social | none | channel subscriptions; historical video, liked, comment |
| r-9bf2053727 | rabdi | social | social | none | channel subscriptions; historical video, liked, comment |
| r-741326a331 | rabdi | telemetry | telemetry | logistics | lat, lng, geohash, distance, athlete, activity |
| r-4667789033 | rabdi | unclear | unclear | none | opaque short keys only |
| r-3d28fdd609 | rabdi | unclear | files | unclear | file, storage, provider; related checkpoint, archive, byte |
| r-be5be88859 | rabdi | unclear | game | unclear, marketplace | creature, rarity (common/epic/legendary), catched, latitude |
| r-635d787837 | rabdi | unclear | unclear | none | opaque short keys only |
| r-89dbeb9dd7 | rabdi | unclear | unclear | none | opaque short keys; peer/anchor/bind values |
| r-5ae817711b | rabdi | unclear | unclear | none | no usable evidence |
| r-6bc4d89dc6 | rabdi | unclear | unclear | registry, telemetry | scan, finding, scanner, verdict, hostname: security scans |
| r-c07c651f33 | rabdi | unclear | test | unclear | a demo import: title only, historical task |
| r-adfe573385 | rabdi | unclear | unclear | none | opaque short keys only |
| r-ac2051b692 | rabdi | unclear | unclear | registry | incident, artifact, registry, action |
| r-045630155f | rabdi | unclear | files | registry, unclear | build, commit, output, repo, site, swarm |
| r-8b0be2786c | rabdi | unclear | unclear | none | opaque short keys; action values |
| r-2ff31959d1 | rabdi | unclear | social | marketplace, unclear | handle, bio, niche, channel; historical audience, campaign |
| r-ee0a42545f | rabdi | unclear | identity | unclear | access, grant, vault, refusal, disclosure |
| r-7ba708f363 | rabdi | unclear | identity | unclear | trust, steward; consent, approval, invite values |
| r-e455d7992a | rabdi | unclear | unclear | agents | agent, seq, action, recall, blocked |
| r-c6eb57f615 (ref) | rabdi | finance | betting/price-predictions | none | reference: stake, multiplier, payout, outcome, direction; win/loss/tie values |
| r-f526f29616 (ref) | rabdi | finance | finance/mev-analysis | none | reference: searcher, victim, extracted, injected slippage; historical bonded, slashed |
| t-9626e536d3 | tiramisu | agents | finance/trading-signals | unclear, agents | caller, settlement; direction, stop, target payload keys |
| t-2c0a386c17 | tiramisu | civic | civic | logistics | district, ward, dispatched, manifest, qty |
| t-db71c9bbda | tiramisu | civic | civic | none | case, dept, district, policy, service, due |
| t-81d609719f | tiramisu | finance | finance/trading | finance | trade, side, leverage, pnl, profit, loss; borrow/supply values |
| t-4a4c090343 | tiramisu | health | health | none | batch, expiry, mfr, manufacturer, severity |
| t-3b9b558f45 | tiramisu | health | health | unclear | alert, batch, lab, exp |
| t-70c69e47b2 | tiramisu | identity | registry | identity | compiler, verified, verdict, match/mismatch: verified contracts |
| t-3ea5f94089 | tiramisu | identity | identity | none | consent, fiduciary, principal, processor, withdrawn |
| t-265f48fb96 | tiramisu | registry | registry | civic | notice, filed, jurisdiction, requester, outcome |
| t-0bd7f273e3 | tiramisu | registry | registry | unclear | entry, anchor, seq |
| t-cccf4fa402 | tiramisu | social | social | none | vote, comment, review, post, flair |
| t-d71e6b1d6b | tiramisu | telemetry | health | telemetry | blood, hospital, donated, eligible, centre |
| t-7d1808d1c8 | tiramisu | unclear | registry | files, unclear | revision, topic, license, markdown |
| t-8ffb633f01 | tiramisu | unclear | finance/market-data | unclear, finance | venue, route, side; deposit/withdraw and exchange values |
| t-a23322b7f1 | tiramisu | unclear | unclear | none | circle, epoch, served; hex-like values |
| t-e792d5b216 | tiramisu | unclear | unclear | none | opaque short keys only |
| t-3c4a96eb8c | tiramisu | unclear | unclear | registry | project, publisher, slug |
| t-4038d5d04b | tiramisu | unclear | unclear | registry, files | repo, branch, commit, decision, milestone |
| t-9073e083c7 | tiramisu | unclear | unclear | agents, finance | session, provider, statement, dispute |
| t-d8b5442fc9 | tiramisu | unclear | logistics | registry, unclear | custody, hop, batch, distributor, actor |

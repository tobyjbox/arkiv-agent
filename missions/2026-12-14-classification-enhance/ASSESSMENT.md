# ASSESSMENT — classification enhancement (S0)

Stage S0 of mission 2026-12-14-classification-enhance. It covers the Phase 1 trace, a recheck of the reference cases on current data, and a staged plan for owner approval. This stage changes no code. All index reads were read-only (`sqlite3 -readonly`) against `data/` on 2026-12-14. The Rabdi decode aggregate was at block 1,934,567, Tiramisu at 3,202,707 and Sorbet at 2,047,071. No wallet addresses, keys or free text appear below; creators are named by role only.

## 1. Summary

- **Why Canton Venues is Unclear.** The reason is in vocabulary assembly, not the word list. `canton-venues.log` records carry both `arkiv.schema` and `kind`. The catalogue picks `arkiv.schema` as the discriminator (`packages/catalogue/src/infer.ts:15`, priority order), so the `kind` values `quotecheck` and `execution` never reach the classifier. It sees only the label (creator projects have none), the discriminator value and field names (`packages/decode/src/assemble.ts:68`).
  - The current unit test (`packages/decode/test/decode.test.ts:50`) passes "execution" in by hand. It therefore passes, while live data stays Unclear.
- **Payload evidence is available without RPC on Rabdi and Tiramisu.** `Entity.payloadPreview` holds the first 256 bytes (`packages/indexer/src/attributes.ts:78-89`). Canton's preview already contains `sizes_usd`, `columns` (with `edge_net_bps`), `gap_bp_limit`, `min_pool_usd` and `venues`. Reading every live preview on Rabdi takes about 0.1 s (92k previews, 22 MB).
  - Previews never reach the classifier today. Only the record detail page reads them (`packages/catalogue/src/detail.ts:34`).
- **Historical schemas are invisible to the classifier.** The catalogue scope is live records plus records created in the last 7 days (`packages/db/src/entities.ts:11`). Fairtown's `bid`, `lot`, `capacity` and `signal`, Kallr's `calls` and Darktrace's two schemas have all expired outside that window. Their attributes are still in the `Attribute` table, so a bounded history query can recover them. That query takes about 1.6 s on Rabdi, so it needs its own cache.
- **Project identity is per owner, not per creator.** Creator-attributed projects key on the current owner (`infer.ts:32`). As a result, Fairtown is two projects (two writer wallets), and Kallr is three: `kallr.trades` is now held by two other owners while the original creator still holds the rest. Writer groups (`writers.ts`) already carry creator plus namespace. That gives a defensible "related datasets" relation that changes no identity.
- **Scale of the problem.** On Rabdi, 421 of 617 projects (96,029 live records) are Unclear: 182 with no matching word and 239 with one. Of the live records in Unclear creator projects, 23% have JSON previews, 38% have hex previews (binary or encrypted, to be skipped) and 34% have no payload. Previews are therefore a real but partial source. Discriminator values and categorical field values are the other main source.
- **Recommendation.** Keep `classifyPurpose` unchanged as the baseline. Add a second, deterministic stage fed by a richer, bounded `ProjectEvidence` built during aggregation. Store the result as optional fields on `Purpose`, so older aggregates and every current consumer keep working. Deliver in five stages, S1-S5 below. S1 and the evidence half of S2 can start in parallel with the coder's domain-unclear work. Only S4 touches `project-panel.tsx`.

## 2. Phase 1 trace

### 2.1 Classifier (`packages/decode/src/purpose.ts`)

- **Vocabulary** (`:5-25`): 13 archetypes, each with a flat word list. Shared words are listed under several archetypes, so they vote for each (`price`, `bid` and `offer` appear in both marketplace and finance, `:18`). Generic words carry full weight: `log`, `entry`, `record`, `run`, `source`, `model`, `call`, `pool` and `asset`. One-letter `x` and `y` vote for game.
- **Tokeniser** (`:30-31`): splits camelCase, lowercases, and splits on non-alphanumerics. Plurals are handled by stripping one trailing `s` (`:45`), so `venues` becomes `venue` but `statuses` and `entries` are not handled. There are no compounds (`quotecheck` stays one unknown token) and no abbreviations (`bps`, `usd`, `pnl`).
- **Ranking** (`:40-58`): each archetype counts the distinct matched words.
  - Fewer than `MIN_EVIDENCE = 2` gives `unclear` with confidence 0, and the top archetype's lone word is still returned as evidence (`:52`). That is why Canton shows `venue`.
  - Ties break alphabetically by archetype id (`:50`), so "agents" beats "finance" on equal counts. This is a deterministic bias, not evidence.
  - `confidence` is the top count divided by all matched counts (`:53-56`). It is a share of matched words, not a probability.
  - `runnerUp` is the second archetype when it also has at least 2 words.
  - Evidence is capped at 8 words (`:37`).
- **Order and determinism:** the result is order-independent for a given vocabulary set, because sets are used and ties sort. The vocabulary itself depends on field examples, which are not order-independent (see 2.3).

### 2.2 Evidence passed in (`packages/decode/src/assemble.ts`)

- `:68` builds `vocabulary` from:
  - the label, for label projects only
  - each dataset's `discriminator.value`
  - each dataset's field names
  - Not included: field values or examples, secondary discriminators, payloads, content types, writer groups or history.
- `:46` drops load generators.
- `:56` groups by `projectId = method:label` (`:12`).
- `:86-91` computes writer groups from `arkiv.schema` namespaces and creators. Today these are only shown in the writer view; the classifier doesn't use them.
- Seeded Sorbet datasets enter through `seeded.datasets` with their profile schema (`packages/catalogue/src/seed.ts:136-145`). Field examples there come from the profile's top values, which are order-stable.

### 2.3 Catalogue (`packages/catalogue/src`)

- **Grouping** (`infer.ts:25-53`): the label comes from `project`, `app` and similar attributes, otherwise the owner. The discriminator is the first of `arkiv.schema`, `kind`, `type`, `entityType`, …, `category` that is a non-empty string of up to 64 chars. Only one is kept. Datasets are keyed by project plus discriminator, or by shape.
- **Field examples** (`build.ts:31-46`): up to 3 per field, cut at 48 chars, taken in member iteration order. That order comes from SQL row order, so which 3 values appear is not guaranteed to be stable across rebuilds or incremental refreshes. Any classifier use of categorical values must sort, count and sample them itself rather than read `examples`.
- **Scope and cost** (`load.ts:10`, `entities.ts:11-17`): live records plus records created in the last 7 days (`HISTORY_BLOCKS`). The catalogue is built in the indexer process every 30 s (`packages/indexer/src/cli.ts:29`). In the app it is rebuilt on demand with stale-while-revalidate (`load.ts:37-55`). It is incremental by default (T08 and T14). A Rabdi build takes about 10 s (`load.ts:44`).
- **Inferred names** (`infer-name.ts`): "Canton Venues", "Fairtown" and so on are inferred from dataset prefixes. They are display data only. The assignment forbids name-based overrides, and the classifier must never read `inferred`.
- **AI descriptions** (`describe.ts`): optional, through Anthropic when `ANTHROPIC_API_KEY` is set. They are out of scope here, since the assignment requires local and deterministic classification. Don't feed descriptions into classification.

### 2.4 Index (`packages/db/src`, `packages/indexer/src/attributes.ts`)

- **`Entity.payloadPreview`:**
  - First 256 bytes, cut on a UTF-8 boundary.
  - Hex (`0x…`, 128 bytes) when the payload isn't valid UTF-8 (`attributes.ts:78-89`).
  - Written once at decode time (`enrich.ts:45`).
  - On Rabdi the payload is the first `bytes` attribute named `payload`, `body`, `data` or `content`, otherwise the first `bytes` attribute (`attributes.ts:20-26`). Blobs aren't stored, only the preview.
- **Coverage on live records:**

  | Network | Live | With preview | JSON-looking (`{`) | Hex | Over 256 B (truncated) |
  |---|---:|---:|---:|---:|---:|
  | Tiramisu | 28,266 | 28,265 | 24,885 | 232 | 20,145 |
  | Rabdi | 161,134 | 92,081 | 48,243 | 38,524 | 51,750 |
  | Sorbet (index) | 60 | 6 | 0 | 6 | 0 |

  Most JSON previews are truncated, so parsing must be tolerant: keys up to the cut, no invented fields.
  - Sorbet's seeded records (15.7M) aren't in the index. Their payloads are only read from the node on demand (`apps/arkiv-agent/lib/seeded.ts`). For Sorbet, the evidence is the seed profile's top values and field names, plus no payload sampling (no RPC in aggregation).
- **`Attribute`:** every decoded attribute, including on expired records (checked: Darktrace and Fairtown history from blocks 263k to 418k is still present). 126,054 expired records on Rabdi are decoded. The history query for distinct `arkiv.schema`, `kind` and `type` values per creator over non-live records took 1.6 s and returned 1,312 rows.
- **Undecoded:** 31k of Rabdi's 161k live records have no decoded attributes yet (`decodedBlock` null). They are outside the catalogue and the classifier, which is a coverage limit for the benchmark.

### 2.5 Storage, versioning and consumers

- **Storage.** `decodeAggregates()` (`packages/decode/src/decode.ts:13-25`) writes `decode:v1` (the whole `Decode`, 1.16 MB on Rabdi) and `decode:writers:v1` into the `Aggregate` table. `storeAggregates` runs every 30 s in the indexer (`packages/indexer/src/aggregates.ts:12-19`).
  - Rabdi aggregate runs take 3.8 to 5.9 s in older logs; current telemetry doesn't record it.
  - Nothing versions the classifier. A changed vocabulary takes effect at the next 30 s run, and old aggregates stay readable because the shape doesn't change.
- **API.**
  - `GET /api/decode` serves an overview that keeps only `purpose.archetype` (`apps/arkiv-agent/lib/decode-overview.ts:30`).
  - `?project=` serves full details through `decodeProjectDetails`.
  - The snapshot is cached per network by `indexedBlock:computedAtMs` (`lib/decode-snapshot.ts`).
- **UI.**
  - `components/decode/project-panel.tsx:247-251` shows the archetype, "N% of the evidence, then <runner-up>" and "Words in its names: …".
  - `palette.ts:4` holds `ARCHETYPE_COLOR` (a `Record<ArchetypeId, …>`, so a new archetype id breaks typecheck until a colour is added).
  - `lib/catalogue-filter.ts:15` validates domain filters against `ARCHETYPES`.
  - `lib/catalogue-queries.ts:13` builds the domain filter from the decode.
  - `lib/project-groups.ts:27` groups the panel by archetype.
  - `map-guide.tsx:25` says purpose is "a guess from the words in its attribute and dataset names", so that copy must change when other evidence is used.
  - **Parallel work:** mission 2026-12-14-domain-unclear is editing `project-panel.tsx` and `project-groups.ts` now.
- **Tests.**
  - `packages/decode/test/decode.test.ts:37-60` and `:173` test `classifyPurpose` on hand-built vocabularies, including the misleading Canton case at `:50`.
  - No test builds a vocabulary from datasets through `assembleDecode`, which is the gap that hid this.

## 3. Reference cases on current data (Rabdi, block 1,934,567)

Creators are named A to F. Counts are records in the index; "live" counts are now.

| Case | Datasets (live/total) | Project entries today | Current result | Evidence it had | What's available but unused |
|---|---|---|---|---|---|
| Canton Venues | `canton-venues.log` 1,258/1,258, `kind` = quotecheck 629, execution 629; JSON previews | 1 (creator A) | **Unclear**, 0, [venue] | `venue` only | `kind` values; preview keys `sizes_usd`, `columns`, `edge_net_bps`, `best_net`, `out_net`, `gap_bp_limit`, `min_pool_usd`, `venues`, `checked`, `agree`, `max_gap_bp` |
| Fairtown | price 71/73, reputation 153/155 live; bid 0/133, lot 0/123, capacity 0/24, signal 0/18, agent 0/2 historical | 2 (writers B and B′, same datasets) | **Finance**, 0.5, [clearing, price], runner-up marketplace | `clearing`, `price` | fields `commodity`, `soldUnits`, `finalClearingPerUnit`, `seller`, `noShows`, `tier`; commodity values cod, haddock, tomato, rose, marigold, truck_capacity, gpu_hour, cargo_slot; sector fish, flowers, produce, truck, compute; historical `bid`, `lot`, `auction`, `floorPerUnit`, `maxPerUnit` |
| Kallr | call-results 34/34, tracked-callers 9/9 (creator C); trades 16/16 (created by C, now owned by D and D′); calls 0/7 historical | 3 | C: **AI agents**, 0.4, [call, caller]; D and D′: **Finance**, [asset, trade] | `call`, `caller`, `asset`, `trade` | `direction`, `entry`, `exit`, `returnBps`, `stopLoss`, `takeProfit`, `orderType`, `side`; shared creator C plus namespace `kallr` |
| Strike and Bynomo | strike.rounds 575/575, strike.epochs 22/22, bynomo.bets 14/17 (all creator E); strike.bets 0/70 historical (four other writers); bynomo.bench.* 0/42 historical | 1 (creator E) | **Finance**, 0.67, [asset, price] | `asset`, `price` (from `strikePrice`/`endPrice`) | `stake`, `multiplier`, `payout`, `outcome`, `direction`, `betId`, `settledAt`, `priceTop`/`priceBottom` |
| Receipts (inferred Darktrace) | `receipts` 1/4 live; darktrace.lp_claims 0/2, darktrace.searcher_profiles 0/1 historical (all creator F) | 1 (creator F) | **Finance**, 1.0, [pool, slippage] | `pool`, `slippage` | `extractedUSDC`, `injectedSlippageBps`, `legitSlippageBps`, `victim`, `searcher`, `simulationHash`; historical `bondedUSDC`, `slashedUSDC`, `extractions` |

Notes:
- Fairtown is labelled Finance by `clearing` plus `price`, with marketplace tied on distinct words and losing only on the alphabetical tiebreak (finance sorts before marketplace). That is the confidently-wrong case the assignment describes.
- Strike and Bynomo is Finance only through `asset` and `price`, which the assignment lists as generic. The betting fields are all unused.
- Kallr's two kinds of entries disagree today (agents and finance). Shared creator C plus the `kallr` namespace is the defensible link between them. The negative case is a creator who writes unrelated namespaces. Writer groups already key on creator plus namespace, so the relation must require both.
- The darktrace receipts dataset is right today, but only by luck: `pool` and `slippage` are not MEV-specific.
- The project-level split by owner is unchanged by this mission: identities, ownership and URLs stay as they are.
- On Rabdi, aggregate Finance is 12 projects with 1,001 live records, consistent with the 1,011 the assignment reported on 13 December.

## 4. Design proposal

### 4.1 Pipeline

```
catalogue datasets ─┐
writer groups ──────┤                      ┌─ baseline: classifyPurpose(vocabulary)   (unchanged, stored as before)
history summary ────┼─► ProjectEvidence ───┤
preview sample ─────┘   (bounded, sorted)  └─ stage 2: classifyContext(evidence, baseline)
                                                runs when baseline is unclear, or top margin ≤ 1 word,
                                                or a contextual rule fires against the baseline archetype
```

- **`ProjectEvidence`** is a pure, sorted, deduplicated list of `{ term, source, dataset, weight class }`. The sources are:
  - `name` (dataset or namespace tokens)
  - `field` (attribute names)
  - `value` (discriminator and categorical values)
  - `payload-key` and `payload-column` (structural JSON keys and column arrays from previews)
  - `related` (same creator plus namespace, other project)
  - `historical` (expired outside the catalogue window)
- It is built in `packages/decode` from inputs that `decodeAggregates()` gathers once per run, so no request path does this work.

### 4.2 Evidence weighting (initial hypotheses, tuned in S3 on the tuning set only)

| Source | Weight class | Caps |
|---|---|---|
| Domain-specific dataset/namespace tokens and field names | strong (3) | each distinct term counts once per project |
| Discriminator and recurring categorical values (`kind`, `type`, `side`, `status`, `sector`, `commodity`; a value must cover at least 2 records or 5% of the dataset) | strong (3) | ≤ 8 values per field, ≤ 4 fields per dataset |
| Payload keys and column names | strong only in combination (2 each, and only when 2 or more distinct keys match) | ≤ 24 keys per dataset |
| Explicit labels | supporting (1) | — |
| Related datasets (same creator **and** same namespace) | supporting (1), contributes only if it agrees independently with at least one own strong term | never decides alone |
| Historical schemas | supporting (1), tagged `historical` | shown separately |
| Generic words (`price`, `pool`, `call`, `asset`, `log`, `entry`, `run`, `source`, `model`, `x`, `y`, …) | weak (0.5) | never reach a category alone |

- **Deduplication:** a term counts once per project whatever its record volume. Correlated pairs (`price` with `priceTop`; `slippage` with `injectedSlippageBps`) count as one stem.
- **Volume:** neither one high-volume dataset nor one large payload can contribute more than a fixed share. A dataset's total contribution is capped (proposed at 40% of the project score when the project has three or more datasets).

### 4.3 Combined-signal rules

These are the assignment's eight rules, expressed as conjunctions of term families. A rule fires when at least 3 of its families are present from at least 2 distinct sources or datasets, for example:
- finance/market-data: {quote, quotecheck, rfq} + {execution, fill, venue} + {bps, bp, edge, gap} + {liquidity, pool, size_usd}
- marketplace: {commodity, lot, auction} + {seller, buyer, bid} + {clearing, floor, sold}
- betting/predictions: {stake, bet} + {multiplier, odds} + {win, loss, outcome} + {payout}
- trading signals: {caller, call} + {trade, side, direction, entry, exit} + {stop_loss, take_profit}

A firing rule adds a bonus to its archetype and sets the subcategory. Conflicting rules leave the result Unclear unless one wins by a clear margin. The score margin goes into `strength`. "Venue" alone never fires a rule, so an unrelated venue-booking dataset (venue, booking, seats, date) can't become Finance.

### 4.4 Tokeniser

The baseline `words()` stays as it is. The stage-2 tokeniser adds:
- snake_case, camelCase, kebab-case and dot splits (existing)
- plurals: `-s`, `-es` and `-ies`
- a small compound list: `quotecheck`, `stoploss`, `takeprofit`, `pnl`, `orderbook`
- abbreviations: `bps` and `bp` (basis points), `usd`, `usdc`, `qty`, `px`, `ccy`
- digits stripped (`v1`, `gpu_hour` becomes `gpu hour`)

It never emits anything but `[a-z]` tokens of 2 to 24 chars. That makes the evidence safe to display: no numbers, addresses or hashes.

### 4.5 Sampling bounds (per run, per network)

- **Previews:** read at most 4 per dataset per discriminator value, chosen deterministically by the lowest `key`. At most 32 per project and 6,000 per network. Use only previews that parse as a JSON object or array prefix (tolerant of truncation), and skip `0x` hex, sealed content types and invalid UTF-8.
- **Parsing:** walk at most 3 levels deep and 64 keys per preview, plus string elements of arrays named `columns` or `headers` (≤ 32). Values are never kept, except strings of 2 to 32 `[a-z_]` chars that are themselves keys of a categorical field.
- **Categorical values:** taken from SQL aggregates (`GROUP BY name, value` over the catalogue scope, limited to `str` attributes with 64 distinct values or fewer per dataset), not from `examples`.
- **History:** distinct (creator, `arkiv.schema`/`kind`/`type`, field names) for non-live decoded records outside the 7-day window. It is cached separately and recomputed when the expired count changes or every 15 minutes, because it takes about 1.6 s on Rabdi.
- **Budget:** in S5, the whole stage must add no more than 1.5 s to a Rabdi aggregate run, with peak memory measured.

### 4.6 Taxonomy

- Keep the 13 primary archetypes and `unclear`, so filters, colours, URLs and stored aggregates keep working.
- Add an optional `subcategory` (Finance only at first): `market-data`, `trading`, `trading-signals`, `predictions`, `mev-analysis`, `lending`, `payments`, `insurance`, `rwa`. Each is added only if the reviewed sample supports it.
- Fairtown stays a primary Marketplace project. Strike and Bynomo becomes Finance with subcategory `predictions`. The alternative is a new primary "Betting", which would need a colour and filter id; I recommend against it unless Toby prefers it.

### 4.7 Contract (back-compatible)

`Purpose` keeps `archetype`, `confidence`, `evidence` and `runnerUp` with today's meanings. It gains optional fields:

```ts
type Purpose = {
  archetype; confidence; evidence; runnerUp;           // unchanged
  classifier?: "baseline@1" | "context@1";               // which stage decided
  subcategory?: string;
  strength?: "strong" | "moderate" | "weak";            // display label; never a %
  summary?: string;                                      // from a fixed template per rule, no chain text
  evidenceDetails?: { source: "name" | "field" | "attribute-value" | "payload-field" | "payload-column" | "related" | "historical"; term: string; dataset?: string }[]; // ≤ 12
  alternatives?: { archetype: ArchetypeId; strength: "moderate" | "weak" }[];
  baseline?: { archetype: ArchetypeId; evidence: string[] }; // when stage 2 overrode it
};
```

- `Decode` gains `classifierVersion?: number`.
- The aggregate key stays `decode:v1`, since old readers ignore new fields. The UI falls back to today's "Words in its names" when `evidenceDetails` is absent.
- `confidence` keeps its share-of-evidence meaning for the baseline. The UI should show `strength` and stop printing "N% of the evidence" once stage 2 decides.
- `summary` sentences come from a fixed, reviewed template per rule (for example "Compares trading venues across order sizes and checks whether published quotes agree with calculated prices."), never from chain text.

### 4.8 Caching and invalidation

- Stage 2 is a pure function of `ProjectEvidence`. Keep a per-network in-memory map from project id to (evidence hash, result) in the indexer process, so unchanged projects reuse their result within a run.
- The history summary has its own cache, keyed by network and expired-record watermark.
- A `CLASSIFIER_VERSION` constant is part of the evidence hash, so a vocabulary or rule change reclassifies everything at the next run.
- Expiring records leave the evidence, change the hash and reclassify.
- Networks never share caches: there is one map per `activeNetwork()`, as `load.ts` already does.

### 4.9 Privacy and untrusted input

- Previews are parsed as data only, with `JSON.parse` on a bounded prefix plus a tolerant key scanner. Nothing is executed, followed or sent anywhere.
- Displayed terms must pass the tokeniser's `[a-z]{2,24}` rule and come from keys or categorical values. Free-text values, addresses, hashes and numbers can never appear.
- Fixtures are sanitised: renamed projects, synthetic keys and wallets.
- There are no external calls and no API keys. A local language model is a possible later step, justified only if S5 shows a residual set of Unclear projects (with JSON previews and no rule match) that a model fixes on the evaluation set without increasing errors.

## 5. Staged plan

Each stage ends with the gate (unit, typecheck, build, plus e2e where the UI changes) and an orchestrator review. Code merges and the restart of the running indexers wait for Toby's OK.

### S1: Baseline, fixtures and harness (no behaviour change)

- **T-S1a** (coder2, frontier): sanitised fixtures in `packages/decode/test/fixtures/classification/`, each a small `Dataset[]` plus previews plus history.
  - Covers: the 5 reference cases, a renamed Canton variant, a truncated preview, a single-kind sample, a venue-booking negative, and a creator with unrelated apps.
  - Adds an `assembleDecode`-level test that pins today's real behaviour: Canton is Unclear, replacing the misleading vocabulary-only case at `decode.test.ts:50`.
- **T-S1b** (coder, standard): an offline benchmark CLI, `packages/indexer/src/classify-bench.ts`.
  - Copies the index to the scratchpad with `sqlite3 .backup` (read-only on the source).
  - Builds the catalogue and decode inputs, runs the classifiers and writes JSON plus a markdown table per network: network, block, snapshot hash and sampling settings.
  - Records baseline metrics, including Sorbet's seeded data as a separate row.
- **Depends:** none. Runs in parallel with domain-unclear, since there are no shared files.
- **Acceptance:**
  - Fixtures carry no real names, addresses or IDs.
  - The harness reproduces today's numbers (Rabdi: 617 projects, 421 Unclear).
  - Runtime and peak RSS are recorded.
- **Risk:** live data drifts during the run. Mitigated by benchmarking only on snapshot copies.

### S2: Evidence gathering

- **T-S2a** (coder2, frontier): `ProjectEvidence`, the tokeniser, the categorical-value and secondary-discriminator query, the preview sampler and tolerant key scanner, and the history summary with its cache. All pure functions are unit-tested on the S1 fixtures, including the truncated, malformed, binary, encrypted and row-order-shuffled cases.
- **Depends:** S1a.
- **Acceptance:**
  - Evidence is identical under shuffled row order.
  - Bounds are enforced and tested.
  - The added aggregate time on a Rabdi snapshot is measured.
- **Risk:** the categorical query cost on Rabdi. Fall back to the catalogue's member maps, which are already in memory, if the SQL is slow.

### S3: Contextual scoring

- **T-S3a** (coder2, frontier): `classifyContext` with its weights, the combined rules, the related-dataset rule (creator plus namespace, agreeing evidence only) and the Finance subcategories. The baseline is stored next to it.
  - The S1 tuning set (Canton, Fairtown, Kallr and the negatives) is used for tuning.
  - An evaluation set is fixed before tuning starts: 40 Rabdi and 20 Tiramisu projects, chosen by a seeded hash of the project id, stratified by baseline archetype, and including at least 10 non-Finance projects. Strike and Bynomo and the receipts case sit in the evaluation set.
- **Depends:** S2.
- **Acceptance:**
  - Canton gives Finance/market-data, including when renamed.
  - Fairtown gives Marketplace.
  - Kallr's entries agree without merging.
  - The unrelated-apps creator doesn't leak.
  - Generic words alone never classify.
- **Risk:** overfitting to the reference cases. Mitigated by the held-out set and by reporting disagreements.

### S4: Contract and explanation UI

- **T-S4a** (coder2, standard): the optional `Purpose` fields, `classifierVersion`, and `decodeProjectDetails` passing them through.
  - The project panel shows the evidence by source (current, related, historical), the strength word and alternatives, with a fallback to "Words in its names" on old aggregates.
  - `map-guide.tsx` copy is updated.
  - Filters and colours are unchanged.
- **Depends:** S3, and the **domain-unclear mission merged** (it edits `project-panel.tsx` and `project-groups.ts`).
- **Acceptance:**
  - An old `decode:v1` fixture still renders.
  - The e2e for the project panel is updated.
  - No percentage is shown for stage-2 results.
- **QA** (qa): a UI pass on all three networks at 1024 px and wider.

### S5: Performance, benchmark and review

- **T-S5a** (coder2, frontier): run the S1 harness on fresh snapshots of every network, then write the before-and-after table, the category transition table, and the reviewed sample results. Tuning and evaluation results are kept separate, and the expected category and supporting evidence are recorded for each.
  - Includes runtime and peak memory for the classification step and the whole aggregate.
  - Ends with a write-up of the scoring model and the unresolved cases.
- **T-S5b** (security): review the preview parsing, the displayed-term allow-list, the fixtures and the logs for leaks.
- **Depends:** S4.
- **Acceptance:** every Phase 6 criterion is ticked or explained. Owner approval is needed before the merge, and again before restarting the indexers so live aggregates pick it up.

### Parallelism

S1a and S1b run in parallel now, alongside domain-unclear. S2 and S3 are sequential and touch only `packages/decode` plus one read helper in `packages/db`. S4 waits for domain-unclear to merge. S5b can start as soon as S2 lands.

## 6. Open questions for Toby

1. **Betting/predictions:** a Finance subcategory (recommended), or a new primary archetype? The new primary would need a colour and filter id.
2. **Showing stage-2 results:** may the panel stop showing "N% of the evidence" and use strong, moderate or weak instead?
3. **History refresh:** is a 15-minute refresh for the history summary acceptable? It costs about 1.6 s per refresh on Rabdi.
4. **Live rollout:** once merged, may the indexers restart to pick up the new classifier? Or should stage 2 sit behind an env flag (`DECODE_CONTEXT=1`) at first?

## 7. Assumptions and limits

- **Network checks:** all figures come from the local indexes on 2026-12-14. Testnet data will drift, and the fixtures protect the regression cases.
- **Sorbet:** its 15.7M seeded records have no previews in the index, and aggregation can't use RPC, so Sorbet gets only field-name and profile-value evidence. It is reported separately.
- **Undecoded records:** 31k live Rabdi records are undecoded and stay outside any classifier until the indexer decodes them.
- **Not measured yet:** aggregate runtime isn't in the current telemetry. S1 measures it.

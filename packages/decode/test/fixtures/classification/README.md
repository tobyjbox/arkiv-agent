# Classification fixtures

Sanitised regression fixtures for project classification (mission 2026-12-14-classification-enhance, S1a). They stand for the reference cases in the assignment, rechecked on Rabdi at block 1,934,567 (ASSESSMENT.md §3). Every name, wallet, key, hash and value here is synthetic or renamed:

- no real project names, dataset IDs, wallet addresses or free text
- wallets are `0x00…f1000 + n`
- hashes are counters

`classification-fixtures.test.ts` fails on any address outside that range and on the reference projects' real names.

## Format

Each `*.json` file is one case (`Fixture` in `load.ts`):

- `records`: record templates (`count` copies). Each template has:
  - `owner`; `creator` when ownership moved
  - `status`
  - `age: "history"` for records created before the catalogue's 7-day window
  - `attrs` as `[type, value]`. An array value cycles per copy, `{i}` is the copy number, `{hash}` a synthetic hash, `{wallet:n}` a synthetic wallet.
  - `payload` (JSON) or `binaryBytes`. The preview is cut to 256 bytes exactly as the indexer does.
- `projects`: the project entries the case is about. Each has:
  - `match`: owner number or label
  - `baseline`: what `classifyPurpose` gives today through `buildDatasets` and `assembleDecode`, pinned so S1 changes no behaviour
  - `expected`: archetype, optional subcategory, `acceptable` alternatives and `mustNot` categories
  - `why`: one line
- `set`: `tuning` or `evaluation` (below).

`load.ts` expands a fixture into catalogue `Member`s and splits them into:

- `current`: live records, or records created within the window. This is what Decode sees today.
- `history`: expired before the window. They are still in the index's attribute table and are the S2 history input.

It also returns `previews` by record key. `decodeOf(current)` runs the real catalogue grouping and `assembleDecode`.

## Cases and split

The tuning cases may shape S3 weights and rules. The evaluation cases may not: they measure how well the classifier generalises. Their expectations were fixed before any tuning (ASSESSMENT §5 S3).

| File | Set | Stands for | Baseline today | Expected |
|---|---|---|---|---|
| market-data-venues | tuning | Canton Venues | Unclear [venue] | Finance, market-data |
| market-data-renamed | tuning | the same, renamed (no domain word in its name) | Unclear [log] | Finance, market-data |
| market-data-truncated | tuning | the same, previews cut before the structural keys | Unclear [log] | Finance (Unclear acceptable) |
| market-data-single-kind | tuning | the same, only `quotecheck` records | Unclear [log] | Finance (Unclear acceptable) |
| venue-booking-negative | tuning | an unrelated event-venue booking app | Unclear [venue] | not Finance (Unclear or Marketplace) |
| commodity-auctions | tuning | Fairtown (two writer entries) | Finance [clearing, price] on a tie | Marketplace |
| trading-calls | tuning | Kallr (creator entry plus two trade owners) | AI agents / Finance / Finance | Finance, trading-signals, for all three; identities unchanged |
| creator-unrelated-apps | tuning | one wallet, two unrelated labelled apps | AI agents / Finance | call log not Finance; desk Finance |
| price-betting | evaluation | Strike and Bynomo | Finance [asset, price] | Betting (new primary, owner decision), price-predictions |
| mev-receipts | evaluation | the unnamed receipts project (Darktrace) | Finance [pool, slippage] | Finance, mev-analysis; history shown as historical |

The S3 evaluation set also includes the 60-project sample fixed in ASSESSMENT §5 S3: 40 Rabdi and 20 Tiramisu projects, chosen by a seeded hash of the project ID and stratified by baseline archetype. The T03 benchmark harness draws that sample from snapshot copies. It isn't stored here, because it is live data.

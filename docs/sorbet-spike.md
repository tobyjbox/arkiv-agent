# Sorbet feasibility spike (T01, mission 2026-12-10-sorbet-spike)

Probed 2026-12-10 between 17:45 and 18:20 UTC, public endpoint only (no key), with the throwaway
scripts in `scripts/spike/` (`sorbet.py`, `sorbet-sdk.ts`, `sorbet-decode.ts`). Sorbet head was about
1,881,500 (2 s blocks, so the chain started about 2026-10-27), chain id 7706815 (`0x7598bf`). No call
was rate limited.

## Answer

**Can ArkivAgent support Sorbet? Yes, and the event side is cheap: Sorbet is a Tiramisu-generation
node. The hard part is its data: almost all of it was seeded at genesis, with no events.**

- **Same node build as Tiramisu.** `web3_clientVersion` is `reth/v2.5.0-189c0df` on both Sorbet and
  Tiramisu (Rabdi: `reth/v2.7.0-a91d851`). The API matches Tiramisu's: `arkiv_query` with `limit` up
  to 200, a node `cursor`, `atBlock`, and `payload`/`contentType` selectable; no `offset`, `count` or
  `ORDER BY`. Our pinned SDK 0.8.1 reads it fully (query builder, cursor pages, `atBlock`,
  `getEntity`, `getEntityCount`); SDK 1.0.1 fails on `offset`, `count` and `ORDER BY`.
- **History is readable like Tiramisu.** `eth_getLogs` on the registry answers at every age in
  5,000-block spans (no Rabdi hot window), so the existing Tiramisu reader indexes Sorbet as is.
- **Our decoders work unchanged with the Tiramisu format.** `readEvents` + `decodeOps` +
  `applyWire(..., "tiramisu")` on 54 live creates matched the node's `arkiv_getEntity` exactly
  (attributes, payload, contentType); the Rabdi format matched 0 of 54. Calldata carries `$payload`
  and `$contentType` cells and typeIds 3/7/8 with no indexed bit.
- **But the data is genesis-seeded.** `arkiv_getEntityCount` is 15,712,156. All but about 60 have
  `createdAt = 0`: block 0 has no transactions and blocks 0–5,999 have no logs, so these entities
  have **no create event, no transaction and no fee**. They are Sourcify contract-verification
  records (attributes such as `chainid`, `address`, `compiler`, `compilerversion`, `abihash`,
  `blocknumber`; gzip payloads), all owned by one address, with `expiresAt` = max u64 (never expire).
- **The only events are a load generator.** About 66 `EntityCreated` per 1,000 blocks since block
  ~6,000 (no other event kind seen), all from one owner with project `arkiv-chain-indexer-baseload`,
  each expiring 900 blocks later. An events-only index of Sorbet holds roughly 124k short-lived
  test records and none of the Sourcify data.

So the owner choice is about the genesis state (see Options).

## Network version at runtime

Yes, partly: `web3_clientVersion` returns the reth version and commit (`reth/v2.5.0-189c0df` on
Sorbet and Tiramisu, `reth/v2.7.0-a91d851` on Rabdi), and `net_version`/`eth_chainId` give the chain.
There is no Arkiv-level version or capability method (`arkiv_version`, `arkiv_getVersion`,
`arkiv_nodeInfo`, `rpc_modules`, `admin_nodeInfo` all return "does not exist"). ArkivAgent could
read `web3_clientVersion` at startup and warn when it differs from the build a network's capability
flags were probed on, but it can't discover capabilities from the node (F21).

## RPC probe results

| Call (our use) | Sorbet |
|---|---|
| `eth_chainId`, `eth_blockNumber`, `getBlock(0)` (chain guard) | works; genesis hash `0x8b2991…ddaf` |
| `eth_getLogs` registry, 1,000 and 5,000-block spans at 2k, 20k, 200k, 1M blocks back and from block 6,000 | works, ~0.1 s per call; a range past the head is rejected (`-32602`) |
| `eth_getBlockByNumber` (full txs), `eth_getTransactionByHash`, `eth_getTransactionReceipt` | works at any age |
| `eth_feeHistory` | works, base fee flat at 1 gwei |
| `arkiv_query` `limit` | max 200 (`limit 201 exceeds the node maximum of 200`) |
| `arkiv_query` `cursor` paging | works |
| `arkiv_query` `offset`, `select.count` | rejected (`unknown field`) |
| `arkiv_query` `select.payload` / `contentType` / `attributeSchema` / `creationFlags` | works |
| `arkiv_query` `ORDER BY` | parse error |
| Query language | `AND`/`OR`, `NOT (…)`; `&&`/`||` removed; `!=` rejected; hex literals must be typed (`addr(…)`, `key(…)`); `$key` has no ordering. Tiramisu answers the same (same build). |
| `arkiv_query` `atBlock` | the seeded set reads at any block (200k back: 0.76 s); queries over post-genesis rows at 500+ blocks back, and some broad head queries, end in an HTTP 504 from the gateway (F22) |
| `arkiv_getEntity`, `arkiv_getEntityCount`, `arkiv_getBlockTiming` | works |
| Rate limit | `RateLimit: limit=1000000000000, reset=1`, `Arkiv-Cost: 10`; no key seen or needed |
| Explorer | `https://sorbet.explorer.arkiv.network` answers 200 |

## Genesis state: snapshot or not

A snapshot reads `$createdAt = u64(0)` through `arkiv_query`, pinned to one block, 200 rows a page:

| Select | ms per page (5 pages) | Bytes per row | Whole set (15.7M rows, 78,561 pages) |
|---|---|---|---|
| everything incl. payload | 715–881 | 5,218 | ~82 GB, ~16.4 h sequential |
| attributes and metadata, no payload | 644–769 | 2,005 | ~31.5 GB, ~15.5 h sequential |
| key only | 598–719 | 78 | ~1.2 GB, ~14.5 h sequential |

- Page time doesn't depend on the fields, so the time is in the node's scan; a cursor page-through
  is sequential. Splitting needs a predicate: `$key` can't be range-compared and there is one owner,
  but seeded rows carry `u64` attributes (`chainid = u64(1)` answers in 0.57 s), so ranges of
  `blocknumber` or `chainid` could feed parallel readers. With no rate limit, 8 readers would bring
  it to about 2 h; **not tested**, and the node may slow under load.
- A pinned block stays readable for the seeded set (200k blocks back answered), so a long snapshot
  can keep one consistent block.
- Store size: our index keeps attributes per entity; at ~2 KB a row that is tens of GB of SQLite
  for Sorbet alone, and the catalogue build (about 10 s for Rabdi's ~217k records) would scale to
  minutes. Both need measuring on a slice before committing to the full set.

What each choice means:

| | History (Events, Insights) | Catalogue | Financials |
|---|---|---|---|
| Events only | load-generator records only | load-generator dataset only | real fees of those writes only |
| + genesis snapshot | seeded rows have no events; they would show as "seeded at genesis", not as creates | Sourcify datasets appear (one owner, so one project) | unchanged: seeded rows have no transaction and cost nothing |

Ask needs neither: it queries the node live, so it sees all 15.7M entities whichever is chosen.

## Code map: every network-name branch

| Where | Branch today | What Sorbet needs | Proposed flag |
|---|---|---|---|
| `core/src/network.ts` | `NETWORK_IDS`, `NETWORKS` | a `sorbet` entry: chainId 7706815, rpc/explorer URLs, `pageSize` 200, `hasPayloadFields` true, `paging` cursor, `keepsPastState` true, env `ARKIV_SORBET_RPC_URL` / `ARKIV_SORBET_API_KEY`; `keyStyle` and `nativeSymbol` to confirm | add `sdk: "0.8" \| "1.0"`, `history: "logs" \| "walk"`, `attrFormat: "tiramisu" \| "rabdi"`, `genesisSeeded` |
| `core/src/client.ts` `createArkivClient` | `network === "tiramisu"` picks SDK 0.8.1 | 0.8.1 client with a Sorbet `defineChain` (the SDK has no `sorbet` chain) | `sdk` |
| `indexer/src/setup.ts` `indexerSetup` | `network === "rabdi" ? rabdi() : tiramisu()` | the Tiramisu setup, parameterised by network (client, env rate, reader) | `history` |
| `indexer/src/abi.ts`, `attributes.ts`, `enrich.ts` | `AttrFormat` `"tiramisu" \| "rabdi"` | `"tiramisu"` format (verified) | `attrFormat` (name it by SDK line) |
| `indexer/src/cli.ts` | calldata cache only for `"rabdi"` | none (Tiramisu path) | `history === "walk"` |
| `indexer/src/verify.ts` | `--attrs` only on `"tiramisu"` | allow it (0.8 `getEntity` rows) | `sdk === "0.8"` |
| `indexer/src/fixtures/record.ts` | Tiramisu client | optional Sorbet fixture recording | none |
| `db/src/path.ts` | per-network DB file and env | `DATABASE_URL_SORBET`, `data/arkiv-agent-sorbet.db` | none (table) |
| `app/api/ask/run/route.ts` | `net.id === "rabdi"` picks the Rabdi runner | the Tiramisu runner with Sorbet's client | `sdk` |
| `lib/ask.ts` | one client per name | a Sorbet client | none |
| `components/ask/ask-view.tsx`, `lib/ask-limits.ts` | Rabdi limits (no `NOT`, indexed only) | none (Tiramisu rules) | `sdk === "1.0"` |
| `app/catalogue/[id]/page.tsx`, `catalogue/src/snippet.ts` | Rabdi snippet or Tiramisu snippet (imports `tiramisu` chain) | 0.8.1 snippet with a Sorbet `defineChain` | `sdk` |
| `app/financials/page.tsx` | Tiramisu keeps its published lifetime finding | the sample rule, as Rabdi | none |
| `lib/first-run.ts`, `lib/network.ts`, page titles | copy per network | Sorbet copy (events minutes; snapshot hours) | none |
| `ask/src/run-rabdi.ts`, `indexer/src/reader.ts`, `walk.ts`, `lanes.ts` | Rabdi only | nothing | none |

With the four flags, Sorbet is a data entry plus copy; most name checks become capability checks.

## Options for the owner gate

1. **Events only (cheapest):** network layer, indexer on the Tiramisu path, Ask, switcher. Full
   backfill is ~380 `getLogs` calls (minutes). Ask covers all 15.7M entities live; catalogue,
   history and financials show only the load generator.
2. **Events plus a genesis snapshot without payloads (recommended, in two steps):** option 1 first,
   then a resumable snapshot importer for `$createdAt = 0`, gated on a 1% trial that measures DB
   size, catalogue build time and partitioned page rate. Payloads stay on the node and load on
   demand through `getEntity`. Brings the Sourcify datasets into the catalogue.
3. **Live only:** no Sorbet index at all; switcher plus Ask (and catalogue pages read from the node).
   Least code, but no history, financials or catalogue analysis.

## Proposed implementation tasks (option 2)

| ID | Task | Persona | Tier | Depends |
|---|---|---|---|---|
| T01 | Network layer: `sorbet` entry, capability flags (`sdk`, `history`, `attrFormat`, `genesisSeeded`) replacing name branches, 0.8.1 client with a Sorbet chain, `web3_clientVersion` check, tests | Coder | standard | — |
| T02 | Indexer on the logs path for Sorbet: setup by flags, DB file, chain guard, verify `--attrs`, recorded Sorbet fixture, events backfill | Coder | standard | T01 |
| T03 | App: switcher, Ask (0.8 runner, Tiramisu rules), snippet, financials rule, first-run and page copy | Coder | standard | T01 |
| T04 | QA: Sorbet parity checks (Ask, catalogue, verify) and e2e across three networks | QA | standard | T02, T03 |
| T05 | Snapshot trial: 1% of the seeded set (partitioned by a `u64` attribute), DB size, catalogue build time, page rate under parallel readers; owner gate on the full import | Coder | frontier | T02 |
| T06 | Snapshot importer (if the gate says yes): resumable, pinned block, "seeded" rows without events, catalogue and history semantics, the import run | Coder | frontier | T05 |

T01–T04 are option 1 on their own.

## Reproduce

`scripts/spike/` (throwaway; Python uses only the standard library; the TypeScript files resolve
packages from a package folder, so copy them into `packages/core` or `packages/indexer` and run
with that package's `tsx`):

- `sorbet.py rpc|query|logs|genesis|all`: the RPC table, query options, logs at every age, genesis
  state and snapshot page cost.
- `sorbet-sdk.ts` (from `packages/core`): SDK 0.8.1 and 1.0.1 against Sorbet.
- `sorbet-decode.ts` (from `packages/indexer`): `readEvents` + `decodeOps` + `applyWire` against
  `arkiv_getEntity`, both attribute formats.

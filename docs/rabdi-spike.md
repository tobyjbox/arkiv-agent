# Rabdi feasibility spike (T01, mission 2026-12-04-rabdi-support)

Probed 2026-12-04 between 16:36 and 16:52 UTC, public endpoints only (no access key), with the
throwaway scripts in `scripts/spike/`. Rabdi head was about 1,508,000 (chain started 2026-10-30,
chain id 7794095, `reth/v2.7.0`). Tiramisu head was about 2,776,000 (started 2026-10-01, chain id
7738577, `reth/v2.5.0`). Neither endpoint returned a 429 during the spike.

## Answer

**Can Rabdi be indexed the way Tiramisu is? No, not as is. Yes, with a different history reader.**

- `eth_getLogs` on Rabdi fails for every block that holds a user write and is older than the node's
  hot window (about 730 to 830 blocks, 25 to 28 minutes, sliding with the head). The error is a
  node gap, not a limit: `-32603 golemdb segment_range_of(transactions): NotImplemented`. Every
  Rabdi block carries one housekeeping transaction (an empty `execute([])` to the registry), so
  "block with a user write" means "block with 2 or more transactions". A range over such a block
  fails whatever its size, address or topic filter, and `blockHash` filters fail the same way. A
  very rare retry succeeded (1 in about 15), so it is not usable.
- Everything else the indexer needs works at any age: `eth_getBlockByNumber` (with full
  transactions, so calldata comes with it), `eth_getTransactionByHash`, `eth_getTransactionReceipt`
  (receipts carry the entity event logs), and JSON-RPC batches.
- So a Rabdi index can be built with the same events and the same store: a **live tail with
  `eth_getLogs`** inside the hot window, and a **block-and-receipt walk** for anything older (one-off
  backfill, and recovery after the indexer has been down for more than ~25 minutes).
- Event ABI and calldata are unchanged: our own `readEvents` + `decodeOps` on 600 Rabdi blocks
  matched 94 of 94 create and patch events to their operations. One wire change: the attribute
  `typeId` now carries an "indexed" flag in bit 7 (see On-chain format).

Per the brief, this is the gate case: Toby decides before T03 to T05 start. The options are at the end.

## RPC probe results

| Call (our use) | Tiramisu | Rabdi |
|---|---|---|
| `eth_chainId`, `eth_blockNumber`, `getBlock(0)` (chain guard) | works | works |
| `eth_getLogs` registry address, 5,000-block spans (indexer `MAX_SPAN`) | works | fails unless the span is inside the hot window (~800 blocks) |
| `eth_getLogs` older than the hot window | works | fails on every block with a user write (`segment_range_of ... NotImplemented`); range, topic and `blockHash` filters alike |
| `eth_getBlockByNumber` (full txs), any age | works | works |
| `eth_getTransactionByHash` (calldata decode), any age | works | works |
| `eth_getTransactionReceipt` (fees; also logs), any age | works | works (`gasUsed`, `effectiveGasPrice` 1 gwei, no L1 fee) |
| `eth_getBlockReceipts` | not tested | method not available |
| `eth_feeHistory` | works | works (base fee flat at 1 gwei) |
| JSON-RPC batch | works | works; each call in a batch costs one rate-limit unit |
| `arkiv_query` old shape (`limit`, `cursor`, `atBlock`) | works, limit up to 200 | works, **limit max 100**; `cursor` paging works |
| `arkiv_query` new shape (`offset`, `select.count`) | **rejected** (`invalid options param`) | works |
| `arkiv_query` `select.payload` / `select.contentType` | works | **rejected** (`unknown field contentType`): no payload concept on Rabdi |
| `arkiv_query` `atBlock` 2,000 blocks back | works | `-32006 state for this block is not retained`; head-pinned reads are fine |
| `arkiv_query` `ORDER BY` | parse error | works on indexed attributes; `$createdAt` is not queryable |
| `arkiv_query` `NOT (a = v)` | works | **`query: store: NotImplemented`** |
| `arkiv_query` predicate on a non-indexed attribute | n/a (all indexed) | **0 rows, no error** (silent) |
| `arkiv_getEntity` | works | works (all fields, attributes incl. `bytes`) |
| `arkiv_getBlockTiming` | works | works |
| `arkiv_getEntityCount` (`pnpm index:verify`) | works (28,819) | works (216,779), though SDK 1.0 dropped it |

Rate limits (response headers): Tiramisu anonymous `RateLimit: limit=600, reset=60` (600 per
minute). Rabdi public `RateLimit: limit=2000` with a ~10 s window (about 200 calls/s), one unit per
call. `arkiv_query` also reports `Arkiv-Cost`: 100 on Tiramisu, 10 on Rabdi. Rabdi also exposes
an `Arkiv-Block-Rewritten` header (not investigated).

## On-chain format: Rabdi vs Tiramisu

- **Registry and events: same.** Address `0x44…44`; `ENTITY_EVENTS_ABI` is byte-identical in SDK
  0.8.1 and 1.0.1, and our `toEvents`/`normalize` read Rabdi logs unchanged.
- **Calldata: same `execute` ABI and op params** (SDK `entity/operations.ts` differs only in an
  import path). `decodeOps` decodes Rabdi transactions as is.
- **Attribute `typeId`: bit 7 is the new "indexed" flag.** Seen on Rabdi: `136` (str+indexed),
  `131` (u64+indexed), `130` (i32+indexed), `129` (bool+indexed), `137` (addr+indexed), alongside
  plain `8` (str) and `7` (bytes). Our `TYPE_TAGS[typeId]` lookup only knows 1 to 10, so today the
  indexer would **drop most Rabdi attributes as unknown types**. Fix: `typeId & 0x7f` for the type,
  keep `typeId & 0x80` as "indexed". Type 6 (`bytes32`) is reserved in SDK 1.0 and read as `key`.
- **No `$payload` / `$contentType`.** No Rabdi create in the sample used `$`-names; payloads are
  ordinary `bytes` attributes (`body`, `payload`), never indexed, up to 128 KiB. Many Rabdi writers
  tag records with an `arkiv.schema` str attribute (SDK 1.0 `defineSchema`), which is a stronger
  dataset key than our schema signature.
- **Activity:** about 4 to 52% of Rabdi blocks carry a user write depending on the period (heavy
  load around block 200,000, about 4% recently). 216,779 entities live now vs 28,819 on Tiramisu,
  some with lifetimes of months.

No test entities were created: live activity was enough.

## SDK strategy

Our SDK use is small: query expressions (`attr` values, `and/or/eq/...`, `render`),
`createPublicClient`, the `tiramisu` chain, and `ENTITY_EVENTS_ABI`.

| Option | Result | Verdict |
|---|---|---|
| SDK 1.0.1 for both, local `defineChain` for Tiramisu | Page 1 works on Tiramisu; `offset` page 2, `count` and `ORDER BY` are rejected by the Tiramisu node, and 1.0 has no cursor. Also `attr` → `schema` rename rewrites Ask and catalogue code, a regression risk for Tiramisu. | No |
| SDK 0.8.1 for both, local chain for Rabdi | The 0.8.1 builder and `getEntity` always send `contentType` and `payload` in `select`, and Rabdi rejects **every** such query. Ask, the indexer's current-state read and `verify --attrs` all fail. | No |
| **0.8.1 stays for Tiramisu; 1.0.1 beside it (pnpm alias) for Rabdi reads** | Tiramisu code unchanged. 0.8.1-rendered expression strings run on Rabdi for every operator Ask compiles to except `NOT` (tested: eq/and/or/startsWith/lt/lte/gte/gt over str, u64, i32, bool, dec, u256, addr, key). 1.0.1 `runQuery` takes a rendered string, pages with `offset`, counts, decodes node rows; `rabdi({ accessKey })` puts the key in the URL path. | **Recommended** |
| Raw `arkiv_query` adapter, no 1.0 | Works (the probes did exactly this), but re-implements row decoding and the key-in-URL chain, and gives no real 1.0 API to check the Rabdi code snippet against. | Fallback |

Recommended shape for T03: a network registry in `packages/core` (`tiramisu`, `rabdi`) with a
per-network reader interface (query page, get entity, count, block/tx/receipt/logs). Tiramisu keeps
today's 0.8.1 client. Rabdi uses `@arkiv-network/sdk` 1.0.1 under an alias (for example
`"@arkiv-network/sdk-v1": "npm:@arkiv-network/sdk@1.0.1"`) only inside core. Expressions keep
coming from 0.8.1 builders; the Rabdi reader sends `render(expr)`.

**Key handling (flag for T03 and T07):** with a key, Rabdi's URL carries it in the path, and viem
puts the URL in every error message (`URL: https://rpc.rabdi…` in `InternalRpcError`). Errors,
logs, API responses and screenshots must redact the path. Tiramisu's key stays in `X-API-KEY`.

## Feature matrix

| Feature | Tiramisu | Rabdi | What changes for Rabdi |
|---|---|---|---|
| Indexer: lifecycle events | works | **works with changes** | Live tail via `getLogs` with spans of at most ~500 blocks while caught up. Older spans (backfill, or a gap over ~25 min) fall back to a block-and-receipt walk on the `segment_range_of` error, into the same `applySpan`. Chain guard per network. One DB per network. |
| Decode (attributes from calldata) | works | **works with changes** | `typeId & 0x7f`, store the indexed bit. In the walk, `getBlock(full)` already carries calldata (no extra `getTransaction`). Current-state reads via `arkiv_getEntity` (1.0 `getEntity`), not 0.8.1. Payload = a `bytes` attribute, not `$payload`. |
| Catalogue | works | **works with changes** | Datasets from decoded attributes as now; prefer the `arkiv.schema` tag when present. Code snippet for Rabdi is SDK 1.0 code (`rabdi({ accessKey })`, `schema` imports, `limit ≤ 100`, `offset`), predicates only on indexed attributes. Payload preview from the `bytes` attribute. |
| Ask | works | **works with changes** | Read through the Rabdi reader (no `payload`/`contentType` select, limit 100, head-pinned). `NOT` is not implemented: rules that compile to `NOT` (`ne`, "has X and not =") must be refused with a clear message on Rabdi. Predicates on non-indexed attributes return 0 rows silently: compile must allow only indexed attributes (known from bit 7) or say so. |
| Pulse | works | **works with changes** | Reads the index, so it follows the indexer. History before the backfill finishes is incomplete. Cohort data (`event-cohorts.json`) is Tiramisu-specific; Rabdi needs its own or none. |
| Financials / cost | works | **works with changes** | Receipts at any age: fee = `gasUsed × effectiveGasPrice` (flat 1 gwei seen). Per-network fee sample and model. GLM price chart unchanged (same token). |
| Insights | works | **works with changes** | Needs history, so full only after backfill. Tiramisu-only labels and bands (for example "Before Tiramisu") per network. |
| `pnpm index:verify` | works | works with changes | `arkiv_getEntityCount` works on Rabdi; `--attrs` must use `arkiv_getEntity`. |

Nothing in the app is "not possible on Rabdi". The real limit is history speed and the query
language gaps (`NOT`, non-indexed attributes).

## Cost of a full Rabdi backfill (public endpoint)

About 1.51M blocks. One `getBlockByNumber(full)` per block, batched 20 per call, plus one receipt
per user write (about 0.2 per block on average across samples, so ~0.3M), skipping housekeeping
`execute([])` transactions. Total about 1.8M calls: **~10 h at a polite 50 calls/s, ~3.5 h at
150 calls/s** (the public window allows ~200/s). It is resumable (same cursor as today). An access
key may raise this (not tested; the brief says public).

## Options for the owner gate

1. **Full parity (recommended):** tail plus a resumable block-and-receipt backfill, one code path
   (the walk is the fallback whenever `getLogs` returns the node error, so it disappears by itself
   if Arkiv fixes the node). First full Rabdi index: hours, once.
2. **From now on:** tail only, plus a snapshot of live entities through `arkiv_query`
   (216,779 / 100 = ~2,200 pages, minutes). Cheaper and simpler, but no lifecycle history before
   the start (deleted/expired entities, past fees, Insights history).
3. **Wait for Arkiv** to implement history `getLogs` on Rabdi (an upstream report is an owner
   action), building only the network layer and Ask/catalogue reads meanwhile.

## Effort estimate (option 1)

| Task | Size | Main work |
|---|---|---|
| T03 network layer | M | Registry, two readers (0.8.1 / 1.0.1 alias), key in header vs URL path with redaction, Rabdi query adapter (limit 100, offset, no payload select), tests. Tiramisu path untouched. |
| T04 indexer + DB per network | L | DB per network and chain guard, `--network`, typeId mask + indexed column, tail span cap, block-and-receipt walker with batching and rate limiting, fallback on the node error, recorded Rabdi fixtures, the backfill run itself (hours, in the background). |
| T05 app | L | Switcher and scoping per T02, Ask rules for `NOT` and indexed-only on Rabdi, SDK 1.0 snippet, payload from `bytes` attributes, per-network cohorts and labels, docs and `.env.example`. |

## Reproduce

`scripts/spike/` (throwaway, not product code; Python uses only the standard library, TypeScript
runs with the repo's `tsx` from a package folder):

- `rpc.sh <net> <method> '<params>'`: one paced call. `probe.py`: shared helper.
- `span.py`, `seg.py`, `window.py`, `flaky.py`, `warm.py`, `perblock.py`, `topics.py`,
  `history.py`, `density.py`: the `eth_getLogs` limits, hot window and block density.
- `old.py`: block, transaction, receipt and fee-history reads at any age.
- `arkiv.py`, `bytesq.py`, `unindexed.py`: `arkiv_*` methods and query-language behaviour on both networks.
- `decode-rabdi.ts`, `names-rabdi.ts`, `bytes-rabdi.ts`: our `readEvents` + `decodeOps` on Rabdi.
- `sdk081-rabdi.ts`, `render-compat.ts`: SDK 0.8.1 against Rabdi, and its rendered expressions on both nodes.
- `sdk101-both.mjs`: SDK 1.0.1 against both networks, run from a scratch install (`npm i @arkiv-network/sdk@1.0.1
  viem@2.57.13`) with `runQuery`, `getEntity` and `getBlockTiming`; results are in the tables above.

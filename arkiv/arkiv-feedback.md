# Arkiv feedback log

A running log of friction, gaps and improvement suggestions for Arkiv (nodes, SDK, docs, hub),
found while building ArkivAgent. Append-only: add entries as you find them, in the same commit as
the work that found them. The October 2026 Tiramisu report is `arkiv/friction.md` (items 1–14);
this log starts with Rabdi.

**Entry format:** `### F<nn> — <one-line finding>`, then: **Date**, **Network** (Tiramisu, Rabdi
or both), **Area** (node, SDK, docs, hub, explorer), **Kind** (Friction, Gap, Suggestion),
**Found in** (mission/task), **What happened** (with versions and exact errors), **What would help**.
Never include access keys, session IDs or personal paths.

### F01 — Rabdi `eth_getLogs` fails for history older than ~25 minutes
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node · **Kind:** Gap · **Found in:** 2026-12-04-rabdi-support T01
- **What happened:** every range that includes a block with a user write older than the node's hot window (~730–830 blocks) fails with `-32603 golemdb segment_range_of(transactions): NotImplemented`, whatever the span, address, topic or `blockHash` filter. Blocks, transactions and receipts read fine at any age.
- **What would help:** implement history `eth_getLogs` on Rabdi, or document the window and the receipt-walk workaround.

### F02 — Attribute `typeId` gained an undocumented "indexed" flag (bit 7)
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node, docs · **Kind:** Friction · **Found in:** T01
- **What happened:** Rabdi calldata carries type ids such as 136, 131, 130, 129 and 137 (type + 0x80). A decoder written against Tiramisu treats them as unknown and drops most attributes.
- **What would help:** document the calldata attribute encoding and flag the change in release notes.

### F03 — SDK 1.0 drops Tiramisu while Tiramisu is still live
- **Date:** 2026-12-04 · **Network:** both · **Area:** SDK, docs · **Kind:** Friction · **Found in:** T01
- **What happened:** `@arkiv-network/sdk` 1.0.1 has `rabdi()` but no `tiramisu`; 0.8.1 builders always select `payload`/`contentType`, which Rabdi rejects. 1.0 paging (`offset`, `count`, `ORDER BY`) is rejected by Tiramisu. One SDK can't serve both live testnets; no migration guide or Tiramisu sunset date is published.
- **What would help:** a Tiramisu → Rabdi migration guide, a stated Tiramisu sunset date, or a compatibility mode in 1.x.

### F04 — Rabdi query language: `NOT` unimplemented, non-indexed predicates silently empty
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node · **Kind:** Gap · **Found in:** T01
- **What happened:** `NOT (a = v)` returns `query: store: NotImplemented`. A predicate on a non-indexed attribute returns 0 rows with no error. Page limit is 100 (Tiramisu 200); `atBlock` older than ~2,000 blocks returns `state for this block is not retained`.
- **What would help:** an error for predicates on non-indexed attributes, `NOT` support, and these limits in the docs.

### F05 — Rabdi access key in the URL path leaks into error messages
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** SDK · **Kind:** Friction · **Found in:** T01
- **What happened:** `rabdi({ accessKey })` puts the key in the RPC URL path, and viem prints the URL in every RPC error, so apps that log errors log the key.
- **What would help:** a header option for the key, or SDK-side redaction in errors.

### F06 — Hub resources page is a 404; docs omit SDK versions and Python
- **Date:** 2026-12-04 · **Network:** — · **Area:** hub, docs · **Kind:** Friction · **Found in:** mission research
- **What happened:** arkiv.network links to https://hub.arkiv.network/resources ("SDK references, guides, and examples"), which returns 404. The docs show install commands without versions and don't mention Tiramisu or a Python SDK.
- **What would help:** fix the link; state SDK versions and network history in the docs.

### F07 — Rabdi keeps no past state, and its query cursor breaks when the head moves
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node, docs · **Kind:** Gap · **Found in:** 2026-12-04-rabdi-support T03
- **What happened:** `arkiv_query` with `atBlock` even one block behind the head fails (`-32006`), and a `cursor` from the previous page fails once a new block lands, about every 2 s (`-32005`). A multi-page read can't be pinned to one block, so pages may come from different blocks. Paging works only by `offset` over `ORDER BY $key ASC` at the head. Tiramisu keeps past state and its cursor works.
- **What would help:** keep recent state for a short window, or make cursors survive new blocks; document the head-only behaviour.

### F08 — Access-key limits undocumented; `Arkiv-Quota-Used-Percent` unexplained
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** hub, docs, node · **Kind:** Gap · **Found in:** 2026-12-04-rabdi-support T08
- **What happened:** the access-keys page promises "elevated rate limits" but shows no numbers. Measured: the keyed limit is `RateLimit: limit=5000, reset=10` (public 2000), batches are charged per call, and a 429 carries `Retry-After`. Keyed responses also carry `Arkiv-Quota-Used-Percent` (1 throughout) with no stated period or size. During single-call runs `remaining` barely moved, while batches drained it per call. The RPC host returns Cloudflare `error code: 1010` to Python's default `urllib` user agent.
- **What would help:** document the per-key window, the longer quota behind `Arkiv-Quota-Used-Percent`, how batches and `Arkiv-Cost` are charged, and the user-agent block (or relax it for JSON-RPC).

### F09 — Rabdi `eth_getLogs` hot window is not stable from call to call
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node · **Kind:** Friction · **Found in:** 2026-12-04-rabdi-support T09
- **What happened:** while recording a test fixture, `eth_getLogs` on the registry for the last 100 and 300 blocks failed with `-32603 golemdb segment_range_of(transactions): NotImplemented`, while 30 blocks worked. Minutes later 150 blocks worked and 400 failed. The window F01 measured (~730–830 blocks) is not a span a client can rely on, so even a live tail needs the block-and-receipt fallback.
- **What would help:** return the retained range in the error (as Tiramisu's "retry with the range A-B" does), or document a guaranteed minimum window.

### F10 — No published brand palette; colours only recoverable from the site's CSS
- **Date:** 2026-12-04 · **Network:** — · **Area:** docs · **Kind:** Suggestion · **Found in:** 2026-12-04-rabdi-support T10
- **What happened:** to align ArkivAgent's light theme with Arkiv, the palette had to be read from arkiv.network's CSS custom properties (`--arkiv-orange` `#FE7446`, `--arkiv-blue` `#181EA9`, `--arkiv-sand` `#F6F4EF`, status colours). There is no brand or press page saying which colours are official, which are for text, or how the orange may be used (it is 2.7:1 on white, so too pale for text).
- **What would help:** a short brand page or press kit for ecosystem builders: official colours with hex values, accessible text variants, and usage rules.

### F11 — arkiv.network's own Content Security Policy blocks its error reporting
- **Date:** 2026-12-04 · **Network:** — · **Area:** website · **Kind:** Friction · **Found in:** 2026-12-04-rabdi-support T10
- **What happened:** every load of https://arkiv.network/ logs two console errors: the Sentry client posts to `http://arkiv.network:8888/api/1/envelope/` (plain http, port 8888), which the page's `connect-src` policy refuses. Error reporting from the site is lost, and the console is noisy for developers inspecting it.
- **What would help:** point the Sentry DSN at an https endpoint that `connect-src` allows (or a tunnel route on the site), or remove it.

### F12 — Rabdi `eth_getLogs` window shrank below 200 blocks, and its error is a retryable `-32603`
- **Date:** 2026-12-04 · **Network:** Rabdi · **Area:** node · **Kind:** Gap · **Found in:** 2026-12-04-rabdi-support T04
- **What happened:** around 20:30 UTC, 10-block `eth_getLogs` ranges 200 and 400 blocks behind head failed with `segment_range_of … NotImplemented`, while 50 and 10 behind worked (T01 measured ~730–830 at 16:50; see F09). The failure is sent as `-32603` "internal error", which generic clients (viem's default retry policy) retry several times before giving up, so every out-of-window call costs seconds. A full history read therefore needs a block-and-receipt walk: measured ~265 blocks/s at 550 calls/s (keyed 400 + public 150, no 429), about 2 calls per block in busy periods, ~1.5 h for the 1.51M blocks.
- **What would help:** history `eth_getLogs` (F01); until then, a stable, documented window and a non-retryable error code (for example `-32601`/`-32005` with "history not available"), or a bulk per-range receipts method so indexers don't spend one call per transaction.

### F13 — Hub ecosystem builds carry no on-chain identifiers
- **Date:** 2026-12-05 · **Network:** Rabdi · **Area:** hub · **Kind:** Suggestion · **Found in:** 2026-12-04-rabdi-support T22
- **What happened:** hub.arkiv.network/ecosystem lists builds per event (for example "ETHGlobal Mumbai · Nov 2026 · Rabdi") with repo and demo links, but no creator wallet, project label or dataset (kind) names. Linking a build to its records needs guessing from dataset name prefixes; several winners could not be matched. The event filter also has no page of its own giving dates or venue.
- **What would help:** an optional wallet or `project` label per build (self-published by the team), and a short event page (dates, network, tracks).

### F14 — Rabdi `arkiv_query` second page by `offset` is about 20× slower than the first
- **Date:** 2026-12-05 · **Network:** Rabdi · **Area:** node · **Kind:** Friction · **Found in:** 2026-12-04-rabdi-support T21 (QA T06 Q7)
- **What happened:** one Ask query over a 1,050-record dataset, 100-row pages at the head, `ORDER BY $key ASC`: page 1 (no offset) answered in 0.46 s, page 2 (`offset: 0x64`) in 9.65 s, both timed inside the server around the single `arkiv_query` call. T06 saw the same (0.4 s, then 9.7 s). Since cursors break with every new block (F07), offset is the only way to page on Rabdi, so every "Load more" pays this.
- **What would help:** a cheap offset (or keyset `$key > last` paging that is documented as fast), or a cursor that survives new blocks.

### F15 — No convention for naming the app that writes a record
- **Date:** 2026-12-05 · **Network:** both · **Area:** SDK, docs · **Kind:** Suggestion · **Found in:** 2026-12-04-rabdi-support T29
- **What happened:** 655 of 796 Rabdi projects (82%) and 62 of 168 on Tiramisu carry no `project`/`app`-like attribute, so tools can only group them by creator wallet. The app's name survives only as a dataset-name prefix (`lookout.v0.alert`, Rabdi's `arkiv.schema` values), and one app often writes from many wallets (one prefix spans 61 wallets), so wallet grouping splits it. Inferring names from prefixes works for about 77% of unnamed Rabdi projects, but is a guess and loses the owner's own spelling (AXIS, Any%, AutoNex).
- **What would help:** a documented convention for an app identifier on every entity (an `app` attribute, or a namespace rule for `arkiv.schema` such as `<app>.<kind>.v<n>`), set by the SDK from one client option, plus a display name the app registers once.

### F16 — Project labels are sometimes per-session UUIDs, not names
- **Date:** 2026-12-05 · **Network:** Rabdi · **Area:** SDK, docs · **Kind:** Suggestion · **Found in:** 2026-12-04-rabdi-support T38
- **What happened:** 30 of 141 real `project`-style labels on Rabdi are UUIDs (for example `7a001269-…`), every one written by the same app, whose dataset names read "Battle Arena". The label looks like a match or session id put in the project slot, so the one app shows as 30 unreadable projects. Tiramisu has none (0 of 106).
- **What would help:** extends F15: say in the docs that the project or app attribute is a stable, human-readable app name, and put per-session ids in a separate attribute (for example `session`), ideally with an SDK option that sets the app name once.

### F17 — `@arkiv-network/sdk` declares no licence in `package.json`
- **Date:** 2026-12-06 · **Network:** both · **Area:** SDK · **Kind:** Friction · **Found in:** 2026-12-06-dependency-security-review T01
- **What happened:** `@arkiv-network/sdk` 0.8.1 and 1.0.1 ship `LICENSE.md` (MIT, "Copyright (c) 2025 Arkiv Network"), but their `package.json` has no `license` field. `pnpm licenses list` groups both under an unknown licence, the npm page shows none, and licence-policy tools flag the package for manual review, even though it is MIT.
- **What would help:** add `"license": "MIT"` to the SDK's `package.json` (and to any other published Arkiv packages), so licence scanners and the npm page read it.

### F18 — SDK 0.8 and 1.0 share one package name, so apps on both networks need an npm alias
- **Date:** 2026-12-06 · **Network:** both · **Area:** SDK · **Kind:** Suggestion · **Found in:** 2026-12-06-dependency-security-review T02
- **What happened:** reading Tiramisu needs `@arkiv-network/sdk` 0.8.x and Rabdi needs 1.0.x (F03), so an app on both installs 1.0.1 as `"@arkiv-network/sdk-v1": "npm:@arkiv-network/sdk@1.0.1"`. Lockfiles and audit paths show the real name, so allowlists, licence and update tools that match the declared name don't see the second copy. Both versions do publish npm provenance and take `viem` as a `^2` peer, which is good.
- **What would help:** while Tiramisu is live, publish the Tiramisu-compatible line under its own name (for example `@arkiv-network/sdk-tiramisu`), or ship one SDK that serves both, so apps don't need an alias.

### F19 — Rabdi has no bulk receipt read, so history replay costs one call per transaction
- **Date:** 2026-12-06 · **Network:** Rabdi · **Area:** node, docs · **Kind:** Gap · **Found in:** 2026-12-06-dependency-security-review T09
- **What happened:** `eth_getBlockReceipts`, `debug_getRawReceipts`, `trace_block`, `parity_getBlockReceipts`, `ots_*`, `eth_newFilter` and `rpc_modules` all return `-32601 … does not exist/is not available` (public and keyed). Per-block `eth_getLogs {blockHash}` on old blocks with a user write mostly fails with the F01 `segment_range_of … NotImplemented` error, but about 11% of blocks answer some of the time with no visible pattern, so it cannot be relied on. Replaying blocks 300,000–309,999 took 10,000 block calls and 39,036 receipt calls (80% of all calls).
- **What would help:** serve `eth_getBlockReceipts` (one call per block would cut that replay from 49,036 to about 19,800 calls), or make history `eth_getLogs` (F01) consistent. Either way, publish the supported method list.

### F20 — Rabdi's block `logsBloom` is reliable but undocumented as a way to skip receipt reads
- **Date:** 2026-12-10 · **Network:** Rabdi · **Area:** node, docs · **Kind:** Suggestion · **Found in:** 2026-12-10-rabdi-receipt-skip T01
- **What happened:** with no history `eth_getLogs` (F01) and no bulk receipts (F19), a replay reads one receipt per transaction. Rabdi's block `logsBloom` turns out to be correct (no false negatives on 20,000 blocks checked against every receipt; 0 of 1,042 sampled transactions in a bloom-ruled-out block carried a registry log), so a walker can skip receipts for blocks whose bloom lacks the registry address or the entity event signatures. The saving depends on traffic: blocks 300,000–309,999 (nearly every transaction writes entities) save 0.4% of calls; 600,000–609,999 save 30% of calls and walk 42% faster. Every block also carries a housekeeping `execute([])` to the registry that emits no logs, which a walker has to recognise by its calldata.
- **What would help:** document that `logsBloom` is maintained and safe to filter on, and document the housekeeping transaction; better still, flag in the block (or a cheap per-block call) whether it holds any entity event.

### F21 — No way to ask a node which API generation or capabilities it has; Sorbet is unannounced
- **Date:** 2026-12-10 · **Network:** all · **Area:** node, docs · **Kind:** Gap · **Found in:** 2026-12-10-sorbet-spike T01
- **What happened:** a third testnet, Sorbet (chain id 7706815), was found through an app's bundle, not docs. Its API is Tiramisu's (same `reth/v2.5.0-189c0df` build: cursor paging, `atBlock`, payload fields, limit 200), unlike Rabdi's (`reth/v2.7.0`). The only runtime signal is `web3_clientVersion`; `arkiv_version`, `arkiv_getVersion`, `arkiv_nodeInfo`, `rpc_modules` and `admin_nodeInfo` don't exist. SDK 0.8.1 reads Sorbet, 1.0.1 doesn't (`offset`, `count`, `ORDER BY` rejected), and neither ships a `sorbet` chain.
- **What would help:** a published list of networks with their API generation and supported SDK line, and an `arkiv_capabilities` (or similar) method so clients can check what a node serves.

### F22 — Sorbet `atBlock` queries over recent rows time out with a bare gateway 504
- **Date:** 2026-12-10 · **Network:** Sorbet · **Area:** node · **Kind:** Friction · **Found in:** 2026-12-10-sorbet-spike T01
- **What happened:** `$createdAt > u64(0)` (about 60 rows) answers at the head in ~1.2 s, but at 500, 1,000, 2,000 or 200,000 blocks back it ends in `HTTP 504` (`error code: 504`) with no JSON-RPC error. `$expiresAt < u64(<max>)` at the head does the same. Queries over the genesis-seeded set answer at any block (200k back: 0.76 s).
- **What would help:** a JSON-RPC error with a reason (timeout, unsupported plan) instead of a gateway 504, and documented limits for past-state queries.

### F23 — Sorbet's 15.7M genesis-seeded entities have no events and no bulk read
- **Date:** 2026-12-10 · **Network:** Sorbet · **Area:** node, docs · **Kind:** Gap · **Found in:** 2026-12-10-sorbet-spike T01
- **What happened:** all but ~60 of 15,712,156 entities have `createdAt = 0`: block 0 has no transactions and blocks 0–5,999 no logs, so an event indexer never sees them. The only way to read them is `arkiv_query` pages of 200 at ~0.75 s each (78,561 pages, ~16 h sequential, ~82 GB with payloads). `$key` can't be range-compared (`key values have no ordering`), there is one owner and no `offset`, so splitting the read needs knowledge of the dataset's own attributes.
- **What would help:** document the genesis seed (what it is, whether it changes), and offer a bulk export or snapshot, or an orderable `$key` / `offset` paging for parallel reads.

### F24 — A client can't learn the size or make-up of Sorbet's seeded set without reading all of it
- **Date:** 2026-12-10 · **Network:** Sorbet · **Area:** node, docs · **Kind:** Gap · **Found in:** 2026-12-10-sorbet-support T08
- **What happened:** to size a local copy we needed how many of the 15.7M seeded records are of each `kind`. There is no `count` (`unknown field count`), and range predicates over the set (`kind = str('verified_contract') AND matchid < u64(5000000)`) end in an HTTP 504; only equality predicates answer quickly. Node order is clustered (the first 10,000 rows were 92% one repeated contract), so paging from the start is not a sample. The query language also rejects double-quoted strings (`untagged strings are only valid for system attributes — write str('…')`), which isn't in the docs we found.
- **What would help:** `count` (or per-attribute value counts) on Sorbet's `arkiv_query`, range predicates that page instead of timing out, a random-sample option, and the query-language literal rules in the docs.

### F25 — Sorbet refuses a query with more than 64 predicates, and the limit isn't documented
- **Date:** 2026-12-10 · **Network:** Sorbet · **Area:** node, docs · **Kind:** Friction · **Found in:** 2026-12-10-sorbet-support T06
- **What happened:** to read the seeded set in parallel we split `verified_contract` by compiler version and needed a catch-all for every other version: `… AND NOT (compilerversion = str('a') OR … )`. With more than 64 predicates in all the node answers `query has too many predicates` (-32004); 64 works. We found the limit by probing. Equality is the only fast predicate on the seeded set (F24), so a catch-all is the only way to be sure a split misses nothing, and the limit caps how finely it can split. `bool(true)` is also refused (`bool takes no wrapper — write the literal true or false`), unlike the other typed literals.
- **What would help:** the predicate limit in the query-language docs (and in the error message), a set-membership predicate (`compilerversion IN (…)`) that counts as one, and a note on which literal types take a wrapper.

### F26 — Query-language string escaping and attribute-name grammar aren't documented
- **Date:** 2026-12-10 · **Network:** Sorbet (and Tiramisu) · **Area:** docs · **Kind:** Gap · **Found in:** 2026-12-10-sorbet-support T07
- **What happened:** the app builds `arkiv_query` strings from attribute names and values read from chain data (`name = str('value')`). Without a documented escape rule for quotes or backslashes inside `str('…')`, or a grammar for which characters an attribute name may hold, a client can only strip quotes and hope, and can't safely quote an arbitrary name.
- **What would help:** the escaping rule for string literals, the allowed attribute-name characters, and ideally parameterised queries (values passed separately from the query text).

### F27 — Sorbet genesis records expire at u64 max, with no "never expires" flag
- **Date:** 2026-12-11 · **Network:** Sorbet · **Area:** node, SDK, docs · **Kind:** Friction · **Found in:** 2026-12-10-sorbet-support T13
- **What happened:** records seeded at genesis report `expiresAt` = 18,446,744,073,709,551,615 (2^64 − 1). The SDK returns it as a `bigint`, but anything that turns it into a JavaScript number rounds it to 18,446,744,073,709,552,000. Our record view first showed "Expires at block 18,446,744,073,709,552,000" (QA T04). Nothing in the docs we found says this value means "never".
- **What would help:** document that u64 max means "never expires" (or add a `neverExpires` flag to entity rows), and note that block numbers above 2^53 must stay `bigint`.

### F28 — The SDK knows the attribute-name and `str` rules; the query docs don't
- **Date:** 2026-12-11 · **Network:** all · **Area:** SDK, docs · **Kind:** Suggestion · **Found in:** 2026-12-11-sorbet-followups T01
- **What happened:** following F26, we found the rules in SDK 0.8.1 rather than the docs. `isValidAttributeName` (`^[A-Za-z][A-Za-z0-9._-]*$`, at most 32 bytes, `$` reserved for system attributes) and `str` (no control characters, at most 128 UTF-8 bytes) are exported, and the query renderer writes `str('…')` with a quote doubled. We now validate names and values read from chain data with them before they go into a raw query string. The renderer itself isn't exported, so code that builds a raw query string has to copy the quote-doubling.
- **What would help:** put the name grammar and the doubled-quote escape in the query-language docs, and export a small helper that renders one `name = value` predicate safely.

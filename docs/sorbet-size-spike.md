# Sorbet seeded data: local size spike (T08, mission 2026-12-10-sorbet-support)

Owner (A50): "I need a way for this to NOT take 31 GB on my local copy." Measured 2026-12-10 between
17:57 and 18:25 UTC on real Sorbet rows (public endpoint), loaded into scratch SQLite files with our
own migrations and sized with SQLite's `dbstat`. Scripts: `scripts/spike/sorbet-sample.py`,
`scripts/spike/sorbet-size.ts`. Sorbet is a bespoke chain for a partner client (owner, 2026-12-10),
so the recommendation is tailored to its data rather than generic.

## Answer

**Don't store Sorbet's seeded rows at all. Store what the views need about them: a Sourcify profile
(per-dataset counts and facet distributions, kilobytes to a few MB), optionally plus one compact
facet row per verified contract (≤1.4 GB worst case). Read single records live from the node.**

- The 31 GB in the first spike was the JSON the node sends without payloads, not our database. In
  our current layout the seeded set would be **51–117 GB**, worse, because each record's ~9–25
  attributes become one text row each in `Attribute`, with two indexes (see below).
- The seeded data is static: it was written at genesis, never expires and has no events, so it needs
  one read, not a sync. The owner's machine can get the result of that read instead of the rows.
- Ask already reads the node live, so it covers all 15.7M records whatever is stored locally.

## What the size is made of

Our layout per record, from 9,543 real `verified_contract` rows (25 attributes each), scaled to 15.7M:

| Object | Bytes per record | Share |
|---|---|---|
| `Attribute` table (one row per attribute, text values) | 3,025 | 41% |
| `Attribute` primary key index (`entityKey, name`) | 2,192 | 30% |
| `Entity` table (without the 256-byte payload preview) | 685 | 9% |
| `Entity` preview column | 342 | 5% |
| `Entity.schemaSig` index (the signature is ~600 characters, repeated per row) | 414 | 6% |
| `Attribute (name, type)` index | ~580 | 8% |
| other `Entity` indexes | 160 | 2% |
| **Total** | **~7,400** | **~117 GB** |

Other Sourcify record kinds have fewer attributes (`compilation` 16, `blob` 11, `sourcefile` and
`code` 9): 3,200–4,900 bytes per record in the same layout, 51–77 GB if the whole set were that kind.
Payloads (936 bytes to 17.5 KB per record, gzip) are not stored today and should stay that way.

The kind mix of the 15.7M is unknown: the node has no `count`, and range predicates over the set
time out (F24). The first 10,000 rows in node order were 95% `verified_contract`, and 92% one
repeated "Deposit" contract, so node order is not a usable sample.

## The data, as the partner's app shapes it

All seeded records have one owner and `projectid = sourcify`, `uploadschema = sourcify-arkiv.upload.v1`.
`kind` splits them into five datasets:

| `kind` | What it is | Attributes worth showing |
|---|---|---|
| `verified_contract` | one verified deployment | `chainid`, `address`, `name`, `compilerversion`, `language`, `evmversion`, `optimizer`, `viair`, `match`, `verifiedat`, `deployer`, `blocknumber` |
| `compilation` | a compilation job | `compilerversion`, `evmversion`, `optimizer`, `optimizerruns`, `viair`, `name` |
| `sourcefile` | a source file | `originalcontenttype`, `size` |
| `code` | bytecode | `originalcontenttype`, `size` |
| `blob` | a part of a large payload | `part`, `parts`, `size` |

Hashes, ids and references (`abihash`, `compilationref`, `stagingid`, `payloadsha256`, `hash`,
`matchid`) are unique per record and only matter when opening one record, which the node serves.

## Options

Sizes for the whole 15.7M seeded set. "Read once" is the one-off read of the set (~16 h sequential,
see below); the measured rows are the ones named.

| Option | Local size | Import | Catalogue | History, financials | Record detail |
|---|---|---|---|---|---|
| A. Rows as today | 51–117 GB (measured) | read once + write | full | seeded rows have no events or fees either way | local |
| B. Entity rows, no attributes | 13–20 GB (measured) | read once | counts only, no fields | as A | live |
| C. Sample of rows (1%) | 0.5–1.2 GB | partial read | approximate, and biased: node order clusters | as A | live |
| D. **Sourcify profile** (per-dataset summaries) | KB–MB (measured: 25 KB for 9,543 rows; grows with distinct values kept, capped at top 20 per field) | read once, stream and discard | datasets, counts, field types and value distributions | "seeded at genesis" counts per dataset | live |
| E. D + compact facet table for `verified_contract` (dictionary-coded, `WITHOUT ROWID`) | 88 bytes per contract (measured): ≤1.4 GB if all 15.7M were contracts | read once | D plus filters and charts by chain, compiler, verification time | as D | live |
| F. Live only | 0 | none | no counts (the node has no `count`) | none | live |
| G. Remote store (a server-side DB) | 0 locally | read once on a server | full | as A | remote |

G needs infrastructure and probably a new dependency (Postgres or DuckDB driver); not pursued.

## Recommendation: D + E (owner outcome A53: browsable locally, core features incl. Decode, ≤5 GB)

A53 (2026-12-10T18:00Z) sets the outcome: Sorbet browsable as a third network locally, summary form
or slower is fine, core features kept including the Decode universe view, ≤5 GB as the design target.
D + E fits it at **≤1.5 GB**:

- **Browsable locally:** E's facet table lists and filters verified contracts (name, chain, address,
  compiler, verification time) without the node; opening one reads the node live.
- **Catalogue:** datasets, counts and field distributions from D.
- **Decode universe:** Decode draws a stored aggregate of dataset nodes and the reference links
  between them, not raw rows. D carries what it needs: one node per Sourcify dataset with its count,
  and links from `key`-typed attributes (`compilationref` on `verified_contract` points at
  `compilation`), so the Decode aggregate can be built from the profile. The builder reads rows today, so it needs a profile input (see Decode universe view below; task T11).
- **History, financials:** the seeded set shows as "seeded at genesis" counts (no events, no fees);
  the load-generator events index as usual.

How it works:

1. **Events stay as planned** (load-generator records, small, they expire): T02 unchanged.
2. **A seed profiler instead of a snapshot importer.** It streams the seeded set once, partitioned by
   `kind = str('…')` (equality answers in ~0.6 s; five partitions) and, within `verified_contract`, by
   `chainid = u64(…)`, keeps per-dataset counts and per-field top-20 value counts (exact for low
   cardinality, capped otherwise), and writes them to `Aggregate` under a `seed:` key with the pinned
   block. Nothing per record is written unless E is chosen. Resumable per partition.
3. **Ship the profile, don't make every machine compute it.** The seed doesn't change, so one run
   (on any machine, or in the background) produces a small JSON file the app can load; a re-run is
   only needed if Arkiv reseeds Sorbet.
4. **Catalogue reads profiles for genesis-seeded networks** (the `genesisSeeded` flag from T01):
   datasets come from the profile instead of from local rows; opening a record or browsing a dataset
   page reads the node live (`arkiv_query` with `kind = str('…')`, cursor pages of 200, `getEntity`).
5. **Payloads never land locally.** A record's payload is fetched on demand and gzip-decoded with
   limits (T07 already covers that).

Size target: **under 1.5 GB for D + E** (D alone under 10 MB), against 51–117 GB for rows and the 5 GB design target.

Time: the one read is the cost either way, ~78,600 pages at ~0.75 s (~16 h one reader). Partitions
by `kind` and `chainid` allow parallel readers (the node shows no rate limit), but parallel speed is
**not measured**; T05 measures it before the full run.

## Decode universe view (F08-01)

What it reads today, per dataset and per record:

| Input | From | Per record? |
|---|---|---|
| Dataset nodes: id, label, project, `live` count (sphere radius) | catalogue datasets (`assembleDecode` `datasets`) | no, per dataset |
| Reference edges: `from` dataset, attribute, `to` dataset, `count`, `broken`, `crossWallet` (`inferLinks`) | every member's `key` attributes (explicit) and key-shaped `str`/`bytes32` values (implicit), each resolved to its target's dataset through the local index | **yes**: each record's references are resolved |
| Writer groups, shapes, conventions | dataset schemas and owners | no |
| Record cloud on a dataset (`graph-3d.tsx`, "newest N of live records") | `/api/decode` reads N records of that dataset | N records, on demand |

How D + E drive it for the 15.7M seeded records, with no per-record rows:

- **Nodes:** D's per-dataset counts give `live` (five Sourcify datasets, one owner, one project).
- **Edges:** the profiler counts references during its one pass. Explicit `key` references
  (`compilationref` on `verified_contract`) are tallied by distinct target, then each distinct target
  is resolved once with `arkiv_getEntity` to its `kind`. In the sample, 9,543 contracts point at 98
  distinct compilations, so this is a few calls per thousand records. `broken` = targets the node
  doesn't return; `crossWallet` is 0 (one owner). Implicit candidates (`abihash`, `stagingid`,
  `payloadsha256`, `hash`, … `bytes32` hashes) are unique per record, so resolving them all would cost
  millions of calls: the profiler resolves a sample of 1,000 values per attribute and keeps the
  attribute only if any resolves (none is expected: they are content hashes).
- **Record cloud:** `verified_contract` from E (local); the other four kinds read one live page of
  200 (`kind = str('…')`) from the node. Node order is not "newest", so the caption says "a page of"
  rather than "newest".
- **Load-generator events:** indexed in full as today, so they appear at full detail next to the
  Sourcify datasets.

Size added: the edge list is a few KB inside the profile; nothing per record. Code: `assembleDecode`
takes catalogue datasets and members today, so it needs a second input (profile datasets with
precomputed edges), and `/api/decode` a node-backed record cloud for `genesisSeeded` networks. That is
its own task (T11 below), so T06 stays the profiler and the facet table.

## Changed task list for this mission

| ID | Change | Task | Persona | Tier | Depends |
|---|---|---|---|---|---|
| T01–T04, T07 | unchanged | as in PLAN.md | | | |
| T05 | **replaced** | Seed profiler trial: profile and facet one partition (`kind = str('compilation')`) end to end, measure page rate with 1, 4 and 8 parallel readers and the profile and facet sizes; report before the full run (no gate needed per A53) | coder | frontier | T02 |
| T06 | **replaced** | Seed profiler + Sorbet views: full resumable profiler (D) and facet table (E), profile file loading, catalogue datasets from the profile on `genesisSeeded` networks, a local verified-contract browser on the facet table, live record pages from the node, "seeded at genesis" copy in history and financials; the profiling run | coder | frontier | T05, T03 |
| T11 | **new** | Decode from the profile: `assembleDecode` profile input (datasets with precomputed edges), profiler edge tally with distinct-target resolution and implicit-ref sampling, node-backed record cloud on `genesisSeeded` networks, caption copy | coder | standard | T06 |

## Reproduce

- `python3 scripts/spike/sorbet-sample.py <out.jsonl> [pages] [query]`: a real sample (200 rows a
  page, pinned block), e.g. `"\$createdAt = u64(0) AND kind = str('compilation')"`.
- `scripts/spike/sorbet-size.ts <sample.jsonl> <scratch dir> [kinds]` (copy into `packages/indexer`,
  run with its `tsx`): loads the sample into one scratch DB per layout (our migrations), measures
  with `dbstat`, prints bytes per record and the 15.7M projection. Delete the scratch dir afterwards.

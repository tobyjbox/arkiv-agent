# T13: Decode fixes from QA T04 (U1, U5, U7)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T06, T07 (merged)
- **Workspace:** branch feat/sorbet-decode-fixes, worktree ~/dev/worktrees/arkiv-agent-sorbet-decode-fixes (created by the orchestrator from main 141b8e1); push this branch only

## Inputs
- QA verdict: `missions/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff (Fails table and Other findings); checklist `docs/sorbet-acceptance.md`; `design/11-sorbet-summary.md` §5.3.
- File ownership: you own packages/decode, components/decode and app/api/decode. T14 (coder, in parallel) owns catalogue rows and the dataset page.

## Milestones
- [x] U1: Decode map applies the catalogue's default hide rule (load generators such as `arkiv-chain-indexer-baseload` hidden by default; same toggle semantics), so map and catalogue agree (1 project, 5 datasets on Sorbet)
- [x] U5: seeded record summary: payload fetched on demand (loading, timeout, Retry); "Never expires" instead of max u64 (and no float rounding of block numbers anywhere); fee line "No fee: seeded at genesis", no explorer reference when there is no transaction
- [x] U7: broken links / across wallets on seeded data say on screen that links can't be checked for seeded data, never "~0"; sample bug: sourcefile sample listed a `kind: code` record (0xbae4…2d21), draw samples from the right dataset
- [x] Should: no sideways scroll at 1024 px once a record summary is open; U3 purpose for Sourcify from `projectid`/`kind` if cheap; tests for each fix

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [x] No new dependencies (never axe-core)
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [x] Never run `playwright install`

## Progress log
- 2026-12-11 claimed (0390d39).
- 2026-12-11T09:33:25Z implementation 56bda5a; gate green; checked on a scratch Sorbet index with the live seed profile (copied, read-only) on :3197. Handoff below.

## Handoff

**Status: review.** Branch `feat/sorbet-decode-fixes`, implementation 56bda5a.

### What changed
| Item | Fix | Where |
|---|---|---|
| U1 | Load generators stay off the map on every network, matching the catalogue's default. The map's aggregate is built once on the server and has no toggle on any network, so I kept that; the catalogue keeps its toggle. | `packages/decode/src/assemble.ts` |
| U5 | Seeded records: attributes come from one node query without the payload (`seededRecordDetail` via `keysQuery`). The payload comes from `/api/records/[key]?part=payload` when the summary opens. States from design/11 §4: loading skeleton, "Still reading…" after 3 s with Cancel, failed after 15 s or on error with Retry, cancelled with "Load contract source", gone, binary, bad gzip, too large; read payloads are cached for the session. Expiry ≥ 2^63 shows "Never expires" (`neverExpires`, never through a float). Origin section: "At genesis (block 0)", "None: seeded at genesis", "No fee: seeded at genesis", no explorer link. Node errors return a generic 502. | `lib/seeded.ts`, `app/api/records/[key]/route.ts`, `components/decode/record-summary.tsx`, `seeded-payload.tsx`, `lib/payload-copy.ts` |
| U7 | On seeded networks, Broken links and Across wallets show "Not checked" with "Can't be checked for seeded data" on screen. Record links shows "~N" and "estimated from a sample of seeded records" (or "Not checked" when the profile traced no links). | `components/decode/link-tiles.ts`, `decode-view.tsx` |
| Sample | Sorbet's `code` and `sourcefile` share one schema signature, so the schema-to-dataset map put `code` examples under sourcefile. Examples are now placed per profile entry (`seedDatasetIdOf`). | `packages/catalogue/src/seed.ts`, `packages/decode/src/seeded.ts` |
| U3 | "verified" and "compilation" added to Registry and records: Sourcify now reads as a registry (evidence: compilation, verified), not Unclear. | `packages/decode/src/purpose.ts` |
| 1024 px | The sideways scroll came from the top bar on every page, not from Decode. Below 1280 px: Search shows only the ⌘K hint (aria-label "Search (⌘K)"), the switcher drops the word "testnet" (the summary tag and the aria-label stay), the sync status uses its short form, and the gaps shrink a little. 1280 px and up are unchanged. | `components/shell/*`, `components/live/sync-indicator.tsx` |
| Also | Map caption says "1 project" / "1 dataset"; the e2e count regexes accept the singular. Seeded summary values no longer break mid-word. | `decode-view.tsx`, `record-summary.tsx`, e2e |

### Checks
- Unit 991/991 (106 files), including new tests for: each fix, the per-entry sample placement, the link tiles, the payload copy states and Sourcify's purpose. Typecheck clean in all 9 packages and the app; `next build` exit 0.
- Real data: a scratch copy of the Sorbet index, with aggregates rebuilt from a copy of the live seed profile.
  - Aggregate: 1 project (registry), 5 datasets, no load generator. 0xbae4…2d21 is now in the `code` sample. The sourcefile sample endpoint returns 10 records, all `kind: sourcefile`.
  - API: record 0xbae4…2d21 has `neverExpires: true`, 9 attributes, 0.11 s; its payload comes separately in 0.04 s (binary, 2,991 bytes). The payload part on Tiramisu returns 404.
  - Browser at 1024 px: a sourcefile record's summary shows the Origin rows, "Never expires" and "Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet just now", with the source preview. With a summary open, scrollWidth equals clientWidth on Sorbet Decode, Tiramisu Decode and the Rabdi catalogue (before: 1312, 1055, 1053).
- e2e on :3197 (scratch indexes): network, decode and the rest of theme pass, 24/28 overall. 4 fail because of the scratch Tiramisu index, not this change:
  - `theme.e2e.ts:61` needs a sync title starting "Last index sync"; the index is mid-history, so it starts "History loading".
  - `colour-key.e2e.ts:16` (×2) and `hub-labels.e2e.ts:12` need a Tiramisu Decode aggregate, which the scratch index doesn't have.
  Please re-run those three files on a full index.
- No new dependencies. Nothing on :3101, the indexers or `data/` was touched (the seed profile was copied to scratch). Arkiv feedback F27 is logged.

### Not done / for QA
- U3 risk: I couldn't diff Rabdi and Tiramisu purposes, because my scratch copies have no attributes. A project there whose vocabulary has "verified" or "compilation" could move towards Registry. Worth a glance on :3101 after merge.
- The map has no load-generator toggle (none on any network); if the checklist wants one, that's a new aggregate variant.
- The payload caption says "contract source" for every seeded kind, as design/11 §4 does. Binary payloads (bytecode, blobs) show their size and "not shown as text".


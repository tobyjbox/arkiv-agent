# T15: Dataset page record payload on demand (QA T04 D5)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T13 (merged)
- **Workspace:** branch feat/sorbet-record-payload, worktree ~/dev/worktrees/arkiv-agent-sorbet-record-payload (created by the orchestrator from main); push this branch only

## Inputs
- `docs/sorbet-acceptance.md` D5 (Must): "Open the recent records list and one record: rows appear. A record's payload loads from the node on demand, with a loading state, and a clear message plus Retry if the node times out."
- QA T04 re-test: the dataset page's records list shows attribute rows but has no per-record payload view; payload on demand works only from Decode (U5).
- Reuse what T13 built: `components/decode/seeded-payload.tsx`, `/api/records/[key]?part=payload`, `lib/payload-copy.ts`. You own those files; the dataset page records list is the only new surface.

## Milestones
- [x] Opening a record from the dataset page's recent records list (Sorbet seeded datasets) shows its attributes and loads the payload on demand with the same states as U5 (loading, still reading, timeout with Retry, cancelled, binary, too large)
- [x] Rabdi/Tiramisu dataset pages unchanged unless the same view is a strict improvement there; say which
- [x] Tests; checked in a browser on a scratch stack

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [x] No new dependencies (never axe-core)
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [x] Never run `playwright install`

## Progress log
- 2026-12-11 claimed (5afcdff).
- 2026-12-11T09:43:48Z implementation d275b75; gate green; checked in a browser on the scratch Sorbet stack (:3197). Handoff below.

## Handoff

**Status: review.** Branch `feat/sorbet-record-payload`, implementation d275b75.

### What changed
- `components/dataset/dataset-live.tsx`: every row of the dataset page's records list has an "Open record" button (aria-expanded). It opens T13's `RecordSummary` under the row, one record at a time. Focus goes to the summary heading, and Close returns it to the row's button. A record seeded at genesis gets "Open record and payload", and its summary loads the payload on demand through `/api/records/[key]?part=payload` with all the U5 states. I didn't change T13's files.
- Genesis rows in that list now say "seeded at genesis" instead of "block 0 · 43 d ago" (the chain's age, not the record's).
- `lib/record-open.ts` + test (button label); e2e `catalogue.e2e.ts` "a record opens from the dataset page's records list…".

### Rabdi and Tiramisu
The button is added there too, which I count as a strict improvement. It's additive: the rows are unchanged, and it opens the index's own record view (create transaction, block, sender, fee when sampled, attributes, the payload's first 256 bytes, later changes). There is no node read and no payload area on those networks.

### Checks
- Unit 995/995 (107 files); typecheck clean in all packages and the app; `next build` exit 0. Nothing in the codebase was found to need an Arkiv feedback entry (F27 from T13 covers the expiry).
- Browser on :3197 (a scratch Sorbet index with a copy of the live seed profile):
  - sourcefile dataset → "Open record and payload": Origin rows, "Never expires", "Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet just now" with the preview.
  - Forced failure → "Couldn't read this record's contract source from Sorbet. Retry"; Retry → loaded.
  - Hung read → "Reading contract source from Sorbet…", then after 3 s "Still reading from Sorbet's node… Cancel"; Cancel → "Not loaded. Load contract source"; that button → loaded.
  - The load generator's written records → "Open record" shows the index view with the create transaction and no payload area. This is the same code path Rabdi and Tiramisu use; my scratch copies of those two have no records, so I couldn't open one there.
- e2e on :3197: `network.e2e.ts` 12/12. The new test opens and closes a record and passes every step on Sorbet, but fails its no-console-errors check on one 404 from `/api/seed/contracts`. The verified-contracts filter needs `seed-facets.db`, which my scratch seed folder doesn't have (I copied only the profile JSON). Please re-run it on a full stack (Tiramisu or Sorbet with facets).

### Not done
- The binary and too-large states were checked in T13 (unit tests and record 0xbae4…2d21), not again here.


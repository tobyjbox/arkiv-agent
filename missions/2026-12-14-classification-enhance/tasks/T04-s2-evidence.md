# T04: S2: ProjectEvidence (tokeniser, categorical values, preview sampler, history summary)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T02, T03 (merged)
- **Workspace:** branch feat/classification-evidence, worktree ~/dev/worktrees/arkiv-agent-classification-evidence (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.1 (pipeline), §4.4 (tokeniser), §4.5 (sampling bounds), §4.8 (caching), §4.9 (privacy), §5 S2 (T-S2a); PLAN.md Amendments (owner decisions; history refresh 15 min).
- S1 fixtures: packages/decode/test/fixtures/classification/ (loader gives current + history inputs). Harness: pnpm bench:classify (register an evidence-only probe if useful).

## Milestones
- [x] Pure `ProjectEvidence` builder in packages/decode: sorted, deduplicated { term, source, dataset, weight class }; sources name/field/value/payload-key/payload-column/related/historical; stage-2 tokeniser (§4.4, emits only [a-z]{2,24})
- [x] Inputs gathered once per aggregate run: categorical values and secondary discriminators via SQL aggregates (str attrs, ≤64 distinct per dataset), bounded deterministic preview sample with tolerant key scanner (skip hex, sealed, invalid UTF-8; no invented fields), history summary with its own per-network cache (15 min or expired watermark). Read helper(s) in packages/db only as needed. Not yet used for classification: classifyPurpose output unchanged
- [x] Tests on the S1 fixtures: Canton evidence includes quotecheck/execution values and edge/bps/min pool keys; truncated, malformed, binary, encrypted, shuffled-row cases; bounds enforced; evidence identical under row shuffle. Added aggregate time measured on a Rabdi snapshot via the harness

## Acceptance criteria
- [x] No change to stored purposes or UI (baseline untouched); gate green (unit, typecheck, build)
- [x] Added aggregate time on Rabdi recorded in the handoff (budget for all of S2+S3: ≤1.5 s per run)
- [x] Indexes and data/ read-only during development; running services untouched; no RPC in aggregation
- [x] Displayed/stored terms carry no values beyond the §4.9 allow-list (no addresses, hashes, numbers, free text)
- [x] No new dependencies (never axe-core); no session IDs, emails or home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14 coder2: claimed (c91744d). Built the tokeniser, the preview key scanner, ProjectEvidence and network gathering, and the history reader with its cache. Tests are on the S1 fixtures. Ran the harness evidence probe on Rabdi and Tiramisu snapshots. Gate green.

## Handoff
- **What (packages/decode):**
  - `terms.ts`: the stage-2 tokeniser. It splits snake, camel, kebab, dots and digits; handles -s, -es and -ies plurals with a keep list; normalises compounds both ways (quotecheck, stoploss, takeprofit, orderbook, pnl), so `stopLoss` gives stop, stoploss, loss; normalises abbreviations (bp/bip→bps, quantity→qty); drops stop words. It emits only `[a-z]{2,24}`, and drops long a-f-only tokens.
  - `payload-keys.ts`: a tolerant scanner, not `JSON.parse`. It keeps keys to depth 3 (at most 64) and the string items of a `columns`/`headers`/`fields` list (at most 32). A key counts only once its closing quote and colon are present; a string cut by the 256-byte limit counts as nothing; a mismatched closer stops the scan. String values are never keys. Hex and non-JSON previews are skipped.
  - `evidence.ts`: `ProjectEvidence` = sorted, deduplicated `{ term, source, dataset, weight }`.
    - **Sources:** name, field, value, payload-key, payload-column, related, historical.
    - **Weights:** strong for own names, fields, values and payload terms; supporting for labels, related and historical; weak for §4.2 generic words, whatever the source.
    - **Categorical values:** `str` fields with at most 64 distinct values; discriminator-like names first, then fewest distinct; at most 4 fields and 8 values. A value counts if it covers 2+ records or 5%, and is identifier-like: no spaces, 32 chars at most. Label, discriminator, content-type, privacy-flagged and free-text or personal fields (name, handle, reason, note, …) are excluded.
    - **Preview sample:** up to 4 per dataset and record kind, round-robin, at most 32 per project and 6,000 per network, live records first then by key. Sealed datasets and records without a payload are skipped.
    - **Related:** only from projects sharing creator **and** `arkiv.schema` namespace, and only those shared datasets' strong terms, added as supporting.
    - **History:** attached by creator: by namespace when the creator has several projects, to its only project otherwise. Dataset ids are `h<11 hex>`, never chain text.
    - **Seeded (Sorbet):** names, fields and profile top values; no previews.
  - `evidence-load.ts`: `loadNetworkEvidence()` reads the catalogue already in memory, previews by primary key (the existing `payloadPreviews()`), and `historySummary()`, which is cached per network for 15 minutes and reset on an `EVIDENCE_VERSION` change.
- **Elsewhere:**
  - `packages/db/src/schema-history.ts`: `schemaHistory(beforeBlock)` returns names and counts only, never values. Tested on a migrated temp db.
  - catalogue `LABEL_ATTRS`/`DISCRIMINATOR_ATTRS` are now exported; no other change.
  - Harness: optional `Classifier.prepare` (timed with classify), plus a registered `evidence` candidate that gathers evidence, logs what it read, and classifies exactly as the baseline.
- **Not wired into `decodeAggregates`:** stored purposes, aggregates and UI are unchanged (harness: 0 mismatches, 0 changed). S3 wires it in when it classifies from it, so production doesn't pay for unused work.
- **Added time (harness, snapshots):**
  - **Rabdi (block 1,935,388):** a cold run took 1,671 ms, of which history was 1,307 ms. That leaves about 364 ms per warm run. Amortised over 30 runs per 15 minutes, it comes to about 0.41 s per run.
    - Read: 617 projects, 54,904 terms, 2,172 previews read (900 scannable JSON), 533 history schemas attached, 152 projects with related evidence. Peak RSS 791 MB (baseline run 759 MB at T03).
  - **Tiramisu (block 3,203,514):** 68 ms. 1,323 previews read (1,216 scanned); 0 history, because its records carry no `arkiv.schema` tags.
  - **Budget:** warm runs fit the ≤1.5 s budget for S2 plus S3. The cold history run every 15 minutes is 1.67 s on its own. S3 or S5 should move the history read off the aggregate step (for example, refresh it after the store, or incrementally by block) if the spike matters.
- **Tests:**
  - `packages/decode/test/evidence.test.ts`: 38 tests, covering:
    - the tokeniser cases (edge_net_bps, sizes_usd, strikePrice, premiumUnits, extractedUSDC, compounds, abbreviations, safety)
    - the scanner (truncation, malformed input, instruction-looking values, bounds, hex and plain text)
    - categorical values (exclusions, caps, order)
    - preview sampling (rare kind kept, caps, network budget, sealed, determinism)
    - the S1 fixtures: Canton values and payload keys; renamed case identical except its name; truncated case invents nothing; single-kind; venue-booking has no market-data terms; Kallr gets related trade terms; unrelated apps get no leak; history is tagged and supporting; generic words are weak
    - every fixture: identical under shuffled and reversed rows, only safe terms and dataset ids
    - binary, sealed and non-object payloads
    - the history cache (TTL, per network)
  - `packages/db/test/schema-history.test.ts`: 1 test.
- **Gate:** unit 1089/1089 (112 files); tsc clean in every package and the app; `next build` exit 0. Indexes were read only through `sqlite3 -readonly` and the harness's read-only `.backup` copies (scratch, deleted). No running service was touched, no RPC was used and no dependencies were added. No Arkiv friction found.

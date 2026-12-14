# T02: S1a: sanitised classification fixtures and assembleDecode-level tests

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T01
- **Workspace:** branch test/classification-fixtures, worktree ~/dev/worktrees/arkiv-agent-classification-fixtures (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §5 S1 (T-S1a), §3 reference cases, §7 limits; PLAN.md Amendments (owner decisions: betting is a NEW primary category).
- classification_enhance.md (Reference cases, Phase 6).

## Milestones
- [x] Fixtures in packages/decode/test/fixtures/classification/: 5 reference cases, renamed Canton variant, truncated preview, single-kind sample, venue-booking negative, creator-with-unrelated-apps negative; each with datasets plus previews plus history as ASSESSMENT §4.1 inputs need; an expected-category manifest (Strike/Bynomo expected = the new betting category)
- [x] assembleDecode-level tests pinning today's baseline (Canton Unclear etc.); replace the misleading vocabulary-only Canton case at decode.test.ts:50 (keep a note why)
- [x] Tuning vs evaluation split recorded (ASSESSMENT §5 S3: tuning set = Canton, Fairtown, Kallr, negatives; evaluation includes Strike/Bynomo and receipts)

## Acceptance criteria
- [x] No behaviour change; gate green (unit, typecheck, build)
- [x] Fixtures carry no real project names, dataset IDs, wallets, keys or free text (synthetic, renamed)
- [x] Indexes and data/ read-only; no new dependencies (never axe-core)
- [x] No session IDs, emails or home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14 coder2: claimed (2110222). Fixtures written as record templates expanded by a test-only loader through the real `buildDatasets` and `assembleDecode`; baselines pinned from that run (they match the live Rabdi results in ASSESSMENT §3). Gate green.

## Handoff
- **What:** `packages/decode/test/fixtures/classification/`:
  - 10 JSON cases plus a README that maps each case to the reference it stands for and records the split
  - `load.ts`, a test-only loader
  - `packages/decode/test/classification-fixtures.test.ts`
  - Tests only; no `src` change, so no behaviour change.
- **Cases:**
  - Tuning: market-data-venues, market-data-renamed, market-data-truncated, market-data-single-kind, venue-booking-negative, commodity-auctions, trading-calls, creator-unrelated-apps.
  - Evaluation: price-betting (expected `betting`, the approved new primary category), mev-receipts.
  - Each project entry has a pinned `baseline` and an `expected` (archetype, subcategory, `acceptable`, `mustNot`) with a one-line why.
- **Loader:**
  - Expands templates into catalogue `Member`s and splits them into `current` (the catalogue's 7-day scope) and `history` (expired before it: the S2 history input).
  - Cuts previews to 256 bytes with the indexer's boundary rule, copied because decode can't import the indexer.
  - `decodeOf()` runs the real `buildDatasets` and `assembleDecode`, so `arkiv.schema` shadowing `kind` is exercised, not hand-fed.
- **Tests:**
  - shape and split
  - sanitisation: no real names as whole words, ASCII only, wallets only in the synthetic `0x0…f1xxx` range
  - inputs: kinds hidden by the discriminator, truncated previews keep only keys before the cut, history split, one entry per owner when ownership moved
  - the pinned baseline per project
  - the four observed failures (market data Unclear on "venue"; commodity Finance on the tie; trading calls agents/finance; betting via asset/price)
  - row-order independence
- **decode.test.ts:50:** the hand-fed Canton vocabulary case is replaced by a word-list test with neutral names, plus one on the vocabulary Decode really builds (Unclear [venue]), with a comment explaining why.
- **Gate:** unit 1039/1039 (109 files); tsc clean in decode and catalogue; `next build` exit 0. No e2e (no UI change).
- **Notes:**
  - The 60-project live evaluation sample (ASSESSMENT §5 S3) is drawn by the T03 harness from snapshot copies, not stored here.
  - The fixture's receipts records have no payload (the real 208-byte previews weren't needed for the case).
  - No index was read for this task (baselines come from the synthetic fixtures). No Arkiv friction found; no dependencies added.

# T09 — Rabdi attribute decoding

- **Persona:** coder (Coder2)
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip)
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-decode, branch feat/rabdi-decode (from main; never push)
- **Port:** 3126 (only if you need the app)

## Inputs
- A09; `docs/rabdi-spike.md` § On-chain format and the feature-matrix Decode row; `scripts/spike/decode-rabdi.ts`, `names-rabdi.ts`, `bytes-rabdi.ts`
- `packages/indexer/src/attributes.ts`, `abi.ts`, `packages/decode/src/types.ts`, `purpose.ts`, `packages/db` (Prisma schema and store), `apps/arkiv-agent/components/decode/palette.ts`, `project-panel.tsx`

## Milestones
- [x] Attribute type: `typeId & 0x7f` gives the type, `typeId & 0x80` gives "indexed". Type 6 (`bytes32`) is read as `key`. Unknown types still skip, as now (f554fe2)
- [x] Store the indexed flag per attribute (DB column plus migration; a Tiramisu index keeps working, with every attribute indexed). Expose it on the decode types so Ask (T05) can refuse predicates on non-indexed attributes
- [x] Payload on Rabdi: no `$payload`/`$contentType`. Treat a non-indexed `bytes` attribute (e.g. `body`, `payload`) as the payload for previews; read an `arkiv.schema` str attribute as the dataset tag where present (decode/catalogue use it ahead of the schema signature)
- [x] Tests: a Rabdi fixture recorded from the public endpoint (a few blocks covering flagged types, `bytes` and `arkiv.schema`); Tiramisu fixtures unchanged and green

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; no Tiramisu behaviour change
- [ ] No network-layer work (that's T03, Coder); read Rabdi in tests through fixtures or a plain viem client
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:14:59Z M1-M3 done (d9f797e): `applyWire(..., "rabdi")` masks bit 7, stores `Attribute.indexed` (migration 20261204180000, default true), type 6 as key, non-indexed `bytes` as payload, `arkiv.schema` as catalogue discriminator; `SchemaField.indexed: false` for Ask. Unit tests green. M4 (recorded Rabdi fixture) next: `eth_getLogs` on the public endpoint now fails for spans of 100 blocks, so recording walks blocks.
- 2026-12-04T17:20:35Z M4 done (255316c): recorded `packages/indexer/test/fixtures/rabdi-window.json` by block walk (new `fixtures:record-rabdi`); fixture tests green. Correction to the line above: the getLogs failure at 100 blocks was not repeatable (150 worked minutes later, 400 failed); logged as F09.
- 2026-12-04T17:20:35Z Gate: pnpm test 662/662, typecheck, build green. Handoff filled; flipping to review.
- 2026-12-04T17:20:49Z Notify intent: event=review, task T09, candidate 255316c, board f8c0e0b; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified by ak-orch.sh thread); route ak-nudge.sh send; attempt 1, result pending.
- 2026-12-04T17:20:55Z Notify result: queued (watcher live), message A2298A4D-A1D2-48E7-A55C-76B11E2FC02D. Queued only: not proof of receipt.

## Handoff
**Branch:** `feat/rabdi-decode` (worktree `arkiv-agent-rabdi-decode`), not pushed. Code commits d9f797e, 255316c on top of main `ee031e0`.

**What changed**
- `packages/indexer/src/abi.ts`: `AttrFormat = "tiramisu" | "rabdi"` (same ids as core `NetworkId`) and `wireType(typeId, format)`. Rabdi: `typeId & 0x7f` is the type, bit 7 the indexed flag, 6 reads as `key`.
- `packages/indexer/src/attributes.ts`: `applyWire(state, wire, format = "tiramisu")`. `Attr.indexed?: false` (set only for an unindexed Rabdi attribute). `EntityState.blobs` holds non-indexed `bytes` attributes; `payloadOf` picks the payload (`payload`, `body`, `data`, `content`, else the first). No `$payload`/`$contentType` handling on Rabdi. Unknown types still skip.
- `packages/indexer/src/enrich.ts`: `createEnricher(..., { format })`, default `tiramisu`. **T04 wires `format: network.id`.**
- `packages/db`: `Attribute.indexed Boolean @default(true)` + migration `20261204180000_attribute_indexed`; decode store writes it; `catalogueAttributes` returns `i`, `entityAttributes` returns `indexed`.
- `packages/catalogue`: `SchemaField.indexed?: false` when any record carries the field unindexed (Ask/T05 refuses predicates on it; snippets should skip it). `arkiv.schema` is the first discriminator, so it groups and names the dataset ahead of `kind`.
- Payload previews on Rabdi come from the chosen `bytes` attribute through the existing `payloadBytes`/`payloadPreview` columns; `contentType` stays null.
- Tests: Rabdi unit tests (attributes, enrich, catalogue) and a recorded fixture `packages/indexer/test/fixtures/rabdi-window.json` (227 KB) with recorder `pnpm --filter @arkiv-agent/indexer fixtures:record-rabdi <from> <to> <owners> [cap]` (plain viem client, public endpoint, no key, no network layer). Tiramisu fixtures and tests unchanged except one type-only line (`blobs: new Map()` in a `CurrentSource` stub).
- `arkiv/arkiv-feedback.md`: F09 (getLogs hot window unstable).

**How to verify:** `pnpm test` (662 pass), `pnpm typecheck`, `pnpm build`. Focus: `packages/indexer/test/attributes.test.ts` "applyWire on Rabdi", `enrich.test.ts` last four cases, `catalogue/test/infer.test.ts` "Rabdi records".

**Deviations and flags**
1. **Fixture writers are not load generators.** The Tiramisu recorder keeps only load-generator txs. Rabdi's two busiest writers in the window are a health-probe test writer (`arkiv.schema = rabdi-health-probe`) and a third-party site-observation writer (`hydra.observation`: public DeFi site script hashes, no personal data). Capped at 3 txs each. Needed for real `bytes` coverage. Swap for a synthetic fixture if you prefer.
2. **`arkiv.schema` discriminator is not network-gated.** A Tiramisu record carrying an `arkiv.schema` str would now group by it. None in the Tiramisu fixture; SDK 0.8 never writes it.
3. **`stateFromSdk` (heavy-patch current read, `verify --attrs`) sets no indexed flag and reads 0.8.1 shapes.** For Rabdi, T04 must map SDK 1.0 `getEntity` rows (including the indexed flag and `bytes` attrs) or skip the current-state read.
4. **Deploy order:** the app now selects `Attribute.indexed`; run the indexer (it migrates) before starting a new app build on an existing DB.
5. **F09 numbering:** main already has F07/F08 (from T03/T08); this branch appends F09 after F06, so the merge may need a trivial append resolution.

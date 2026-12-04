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
- [ ] Tests: a Rabdi fixture recorded from the public endpoint (a few blocks covering flagged types, `bytes` and `arkiv.schema`); Tiramisu fixtures unchanged and green

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; no Tiramisu behaviour change
- [ ] No network-layer work (that's T03, Coder); read Rabdi in tests through fixtures or a plain viem client
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:14:59Z M1-M3 done (d9f797e): `applyWire(..., "rabdi")` masks bit 7, stores `Attribute.indexed` (migration 20261204180000, default true), type 6 as key, non-indexed `bytes` as payload, `arkiv.schema` as catalogue discriminator; `SchemaField.indexed: false` for Ask. Unit tests green. M4 (recorded Rabdi fixture) next: `eth_getLogs` on the public endpoint now fails for spans of 100 blocks, so recording walks blocks.

## Handoff

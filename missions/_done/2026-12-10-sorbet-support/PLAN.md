# PLAN — 2026-12-10-sorbet-support (DRAFT, awaiting owner approval)

## Research
See `docs/sorbet-spike.md`. Sorbet (chain 7706815) runs Tiramisu's node build: SDK 0.8.1, getLogs at any age and the Tiramisu attribute format all work unchanged. 15.7M of its entities (Sourcify contract records, one owner, never expire) were seeded at genesis with no events, transactions or fees; the only events are a load generator (~66 creates/1,000 blocks, 900-block lifetime).

## Owner gate (choose one)
1. **Events only:** T01–T04 (+ T07 security). Ask covers all 15.7M live; catalogue/history/financials show only the load generator.
2. **Events + genesis snapshot without payloads (spike's recommendation):** option 1, then T05 trial (1%), a second owner gate, then T06 importer. Est. ~31.5 GB DB, ~2–16 h import.
3. **Live only:** network + switcher + Ask, no index. Least code; no history, financials or catalogue analysis.

## Scope (option 2; options 1 and 3 drop rows)
Add `sorbet` as the third network everywhere ArkivAgent has networks, with capability flags replacing name branches. Default network stays Rabdi.

## Non-goals
Sourcify Explorer features; payload storage for the seeded set; changing Rabdi/Tiramisu behaviour.

## Tasks
| ID | Task | Persona | Tier | Depends |
|---|---|---|---|---|
| T01 | Network layer: `sorbet` entry, capability flags (`sdk`, `history`, `attrFormat`, `genesisSeeded`) replacing name branches, 0.8.1 client, `web3_clientVersion` check, tests | coder | fast | — |
| T02 | Indexer on the logs path for Sorbet: setup by flags, DB file, chain guard, verify `--attrs`, fixture, events backfill | coder | fast | T01 |
| T03 | App: three-way switcher, Ask (0.8 runner), snippet, financials, first-run and page copy | coder2 | fast | T01 |
| T04 | QA: Sorbet parity (Ask, catalogue, verify) and e2e across three networks | qa | fast | T02, T03 |
| T07 | Security: new endpoint in the allowlist, gzip payload handling (decompression limits), no new key leaks | security | alt-frontier | T02, T03 |
| T05 | Snapshot trial: 1% of the seeded set, DB size, catalogue build time, parallel page rate; owner gate | coder | frontier | T02 |
| T06 | Snapshot importer (if gate yes): resumable, pinned block, seeded rows without events, catalogue/history semantics, run | coder | frontier | T05 |

T01 lands first and alone (it touches every seam); T02 and T03 then run in parallel (coder, coder2), with QA and Security after.

## Done criteria
- Sorbet selectable in the app and CLI; Ask, catalogue, history and financials work per the chosen option; Rabdi/Tiramisu unchanged (existing tests green).
- Indexer runs Sorbet on the live stack (data/run) next to the other two.
- QA and Security lanes accepted; gate green (unit, typecheck, build, e2e); Arkiv friction logged; merged and pushed with hygiene.

Approval: owner in chat, 2026-12-10T18:00:37Z (A52, A53: "Make it happen"); unconditional.

## Amendments
- 2026-12-10T17:56:39Z A50: add T08 size spike to the Amendments; option gate waits for it.
- 2026-12-10T18:00:12Z Owner (A52): if summary-level + on-chain payloads fits <= 5 GB with all core features. PLAN implementation rows are rewritten from T08 and released without a further gate; otherwise back to Toby.
- 2026-12-10T18:00:37Z A53 (Toby): unconditional; Sorbet browsable locally, summary/slow OK; ~5 GB target not gate.
- 2026-12-10T18:01:24Z Owner (chat): "fan out as needed, make use of the full squad"; "Tell me when its done and deployed locally". T01 reassigned to coder2 and released with T09 (ux_designer) and T10 (product_collab).
- 2026-12-10T18:06:26Z T08 design adopted (D + E, Decode from profile, <= 1.5 GB). Rows rewritten: T05 trial (dep T01, no owner gate), T06 profiler + views, T11 Decode from profile (new), T04 QA and T07 security deps updated. Task files written for all.

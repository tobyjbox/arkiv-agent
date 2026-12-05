# PLAN — 2026-12-04-rabdi-support

## Research (orchestrator, 2026-12-04)
- **Tiramisu is still live.** `rpc.tiramisu.db-chain.testnet.arkiv.network` answers: chain 7738577, head block timestamp current, entity-registry events still flowing. Backward compatibility is required.
- **Rabdi is live** and is the only testnet the docs and hub name ("Arkiv's current public testnet"; Tiramisu isn't mentioned at all). Chain 7794095 (`0x76edaf`), RPC/WS `rpc.rabdi.db-chain.testnet.arkiv.network`, explorer `rabdi.explorer.arkiv.network`, faucet and access keys on hub.arkiv.network. Public RPC is "heavily rate limited". Block time 2 s, gas token tGLM. No sunset date for Tiramisu is published, and there's no migration guide.
- **SDK break.** We pin `@arkiv-network/sdk ~0.8.1` (has `tiramisu`, no `rabdi`). Current is 1.0.1 (2026-11-02), which has `rabdi({ accessKey })` and **no `tiramisu`**. It also renames `attr` → `schema`, drops `getEntityCount` and compression helpers, and changes `arkiv_query` (offset paging, 100 per page instead of 200, `ORDER BY`, no `atBlock`/cursor). Rabdi's access key goes in the RPC URL path; ours goes in an `X-API-KEY` header. The registry address (`0x44…44`) is unchanged.
- **Indexer risk.** Rabdi refused an unfiltered `eth_getLogs` range ("golemdb segment_range_of(transactions): NotImplemented"), and an address-filtered range of 1,500 blocks returned no entity events. Rabdi may run a different node backend, so our log-walk plus calldata-decode indexer may not work there as is.

## Scope
One ArkivAgent that serves **both** Tiramisu and Rabdi, with a network switcher in the UI and Rabdi as the default. Tiramisu behaviour stays as it is today (backward compatible).

## Non-goals
- Mainnet. Write paths beyond the existing fee experiments. Migrating Tiramisu data to Rabdi.
- Removing Tiramisu (only if Arkiv sunsets it, which would be a later mission).
- Rabdi access-key provisioning (the owner has a key, kept in the repo-root `.env` as `ARKIV_RABDI_ACCESS_KEY`; everything must still work on the public endpoint without it).

## Tasks
| ID | Task | Persona | Tier | Depends |
|---|---|---|---|---|
| T01 | Rabdi feasibility spike: what each ArkivAgent read path can do on Rabdi; SDK strategy | coder | frontier | — |
| — | **OWNER GATE:** Toby reviews T01's findings before anything below is released (brief: "stop and ask") | owner | — | T01 |
| T02 | Network switcher UX spec: picker, per-network links, features missing on one network, empty and indexing states | ux_designer | fast | T01 + gate |
| T03 | Network layer in `packages/core`: network registry (tiramisu, rabdi), per-network client, SDK strategy from T01, key handling (header vs URL path), Tiramisu unchanged | coder | frontier | T01 + gate |
| T04 | Indexer and DB per network: one index per network, chain-id/genesis guard per network, Rabdi reader per T01, `pnpm index --network` | coder | frontier | T03 |
| T05 | App: network switcher (per T02), every page/API scoped to the chosen network, per-network explorer/data links, Rabdi default, gaps shown per T02; README, `.env.example`, docs | coder | frontier | T02, T04 |
| T06 | QA: both networks end to end, Tiramisu regression against main, switcher at 375 px | qa | fast | T05 |
| T07 | Security review: access key in URL path (logs, errors, client bundle, screenshots), network parameter handling (no arbitrary RPC/SSRF), cross-network index confusion | security_whitehat | alt-frontier | T05 |
| T08 | Rabdi access key and rate-limit spike (A08) | qa | fast | — |
| T09 | Rabdi attribute decoding (A09) | coder2 | frontier | — |
| T10 | Light theme design spec, switchable, dark default (A10) | ux_designer | fast | — |
| T11 | Light theme build, part 1: light tokens behind `data-theme`, cookie persistence with server-rendered theme (no flash), chart, status and decode palettes, per `design/09-light-theme.md` and A12 (A13) | coder | frontier | T10 |
| T12 | Light theme build, part 2: theme control on the right of the top bar, footer control below 400 px, command palette entries, keyboard and screen reader; run the spec's 16 acceptance checks (A13) | coder2 | frontier | T05, T11 |
| T13 | Fix the pre-existing decode e2e failure (`decode.e2e.ts:52` vs `decode-progress.ts` phase rule) (A14) | coder | fast | — |

Edges: T01 → gate → {T02, T03}; T03 → T04; {T02, T04} → T05; T05 → {T06, T07}. Light theme (A10, A12, A13): T10 → T11; {T05, T11} → T12 → T06 (QA covers the light theme too). Findings from T06/T07 become new coder rows.

**Contingency:** if T01 shows Rabdi can't be indexed like Tiramisu, the mission pauses at the gate. T03–T05 are re-planned with the owner (for example, Rabdi via live `arkiv_query` only, with history-based features marked unavailable), recorded as an amendment.

## Review lanes
QA (T06) and Security (T07) on all merged code. Orchestrator adjudicates every handoff and is the only merger.

## Done criteria
- With no network chosen, the app opens on Rabdi; the switcher moves every page to Tiramisu and back.
- Tiramisu: every existing feature works as on main today (existing tests and e2e green, no behaviour change).
- Rabdi: every feature the gate decision keeps works against the public endpoint; anything not available on Rabdi is labelled in the UI, not broken.
- `pnpm test`, `typecheck`, `build` and prod e2e green; QA and Security rows closed with no open findings.
- Light theme per `design/09-light-theme.md` (A12 decisions): switchable, dark by default, no flash on load, dark theme unchanged; the spec's 16 acceptance checks pass.
- README, `.env.example` and docs name both networks and their endpoints.
- Merged to `main` and pushed only with owner approval; publish hygiene (noreply email, no session IDs or home paths in commits or task files).

Approval: owner in chat, 2026-12-04T16:35:24Z ("Approve, release T01"). Rabdi key location (repo-root .env, ARKIV_RABDI_ACCESS_KEY) added before approval at owner's question.

## Amendments
- 2026-12-04T16:58:28Z: A06 owner gate decision: option 1, full parity (tail + block-and-receipt backfill). SDK: 0.8.1 stays for Tiramisu, 1.0.1 via pnpm alias for Rabdi reads only in packages/core. Rabdi Ask must refuse NOT and non-indexed predicates clearly. T02, T03 released.
- 2026-12-04T16:59:28Z: A07 owner rule: ongoing Arkiv feedback log in arkiv/arkiv-feedback.md (seeded F01-F06 from T01 and research); rule in repo-root CLAUDE.md and every open task's acceptance criteria.
- 2026-12-04T17:06:34Z: A08 owner: full history confirmed; T08 added (QA spike: Rabdi access key, keyed rate limits, parallel public + keyed endpoints for backfill speed). T04 now depends on T08.
- 2026-12-04T17:09:01Z: A09 owner: new worker Coder2 (arkiv-agent_coder2_claude-code_opus-5.5-med). T09 split out of T04 (Rabdi attribute decoding, Coder2, ready). T04 depends on T03, T08 and T09. T05 goes to Coder2 and depends on T02 and T03, running alongside T04; the two meet at T04's historyStatus(network) contract.
- 2026-12-04T17:17:04Z: A10 owner: T10 light theme design spec (ux_designer), palette aligned to arkiv.network only, switchable, dark default. Outside Rabdi scope; added here because it shares the top bar with the network picker. Implementation row added after owner review of the spec.
- 2026-12-04T17:18:12Z: A11 owner: T04 backfill uses keyed + public endpoints in parallel (~550 calls/s, ~55 min).
- 2026-12-04T17:26:14Z: A12 owner: T10 decisions confirmed (control on right, 3D map dark, info neutral, pink series 5 fine). T11 build row added (coder2, deps T05, T10).
- 2026-12-04T20:32:01Z: A13 owner: put the light theme build in the plan and fan it out to the coders. T11 split: T11 (Coder, now) tokens, persistence and palettes; T12 (Coder2, after T05 and T11) theme control and the 16 checks. T06 QA now also depends on T12.
- 2026-12-05T00:52:26Z: A14 owner: T13 added (Coder) to fix the decode e2e failure that predates the mission, so prod e2e can go green.
- 2026-12-05T08:16:02Z: A15 owner: no axe-core (or @axe-core/playwright), now or in the future. T12 skips design/09 check 11's automated per-page scan; token contrast unit tests remain the contrast cover. Item: inbox/A15-no-axe-core.md.
- 2026-12-05T10:20:48Z: A17 owner: top-bar history badge shows throughput and projected completion while history loads. T15 (Coder, fast). Item: inbox/A17-history-throughput-eta.md.
- 2026-12-05T10:49:56Z: A18 owner: search on the decode 3D map with a dropdown of matches; choosing one zooms to its cluster. T16 (Coder2, frontier). Item: inbox/A18-decode-map-search.md.
- 2026-12-05T10:54:33Z: A19 owner: remove the footer theme switcher (header button stays; phones use the command palette). T17 (Coder, fast). Item: inbox/A19-remove-footer-theme.md.
- 2026-12-05T10:59:33Z: A20 owner: toggle on the Decode project picker to group projects by domain. T18 (Coder2, frontier, after T16). Item: inbox/A20-project-panel-group-by-domain.md.
- 2026-12-05T11:09:30Z: A21 owner: T17 option A (footer theme row kept on phones only). A22 owner: spike T22 (QA) for a Mumbai DevConn hackathon cohort on Rabdi; event cohorts are empty on every network and the 'Tiramisu only' notice is wrong. Build row after the spike, with owner OK.
- 2026-12-05T13:28:44Z: A24 owner: build the ETHGlobal Mumbai cohort on Rabdi (day 2026-11-05) with per-network event cohorts and the notice fix, per T22. T23 (Coder, fast). Item: inbox/A24-rabdi-mumbai-cohort-build.md.

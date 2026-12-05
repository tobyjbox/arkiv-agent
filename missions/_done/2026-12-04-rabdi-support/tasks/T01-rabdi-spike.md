# T01 — Rabdi feasibility spike

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip)
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-spike, branch feat/rabdi-spike (from main; never push)
- **Port:** 3121 (only if you need the app)

## Inputs
- BRIEF.md, PLAN.md § Research (orchestrator's findings: SDK 1.0.1 drops `tiramisu`; Rabdi refused unfiltered `eth_getLogs`; no entity events seen in an address-filtered 1,500-block range)
- Rabdi: https://docs.arkiv.network/networks/rabdi/ , chain 7794095, public RPC (rate limited; no access key)
- Our read paths: packages/core (client, `allLive`), packages/indexer (log walk, calldata decode, fees, aggregates), packages/ask and catalogue (`arkiv_query`), pulse, cost

## Milestones
- [x] Probe Rabdi for every RPC call ArkivAgent makes (eth_getLogs address/topic-filtered at several spans, getBlock, getTransaction/receipt, arkiv_query old and new shapes, arkiv_getEntity, arkiv_getBlockTiming, arkiv_getEntityCount, fee history). Record what works, limits and errors.
- [x] Compare on-chain format: entity event topics and calldata encoding on Rabdi vs Tiramisu (create a few test entities on Rabdi with a faucet-funded TESTNET key only if no activity is visible; never a real key)
- [x] SDK strategy: can SDK 1.0.1 read Tiramisu (local `defineChain` for Tiramisu + 1.0 query against the Tiramisu node)? Or two SDK versions side by side (pnpm alias)? Or 0.8.1 with a local Rabdi chain? Recommend one, with evidence.
- [x] Write `docs/rabdi-spike.md`: feature-by-feature matrix (indexer, decode, catalogue, Ask, pulse, financials/cost, insights) × {works / works with changes / not possible on Rabdi}, recommended architecture, effort estimate for T03–T05

## Acceptance criteria
- [x] Findings doc on the branch; no product code changes (throwaway probe scripts under `scripts/spike/` are fine)
- [x] A clear yes/no: "Rabdi can be indexed the way Tiramisu is" with evidence; if no, what is possible
- [x] Stays within public-endpoint rate limits
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T16:53:44Z 4/4 done. Probes on both public endpoints, no 429s, no test entities needed. Answer: not as is (history eth_getLogs fails on Rabdi), yes with a block-and-receipt reader. Doc docs/rabdi-spike.md, scripts in scripts/spike/. Candidate 1f5afcd.
- 2026-12-04T16:53:50Z notify intent: key 2026-12-04-rabdi-support:T01@1f5afcd71a62c3c777f2d2d49b1302978dfd97e9eview; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (ak-orch.sh get arkiv-agent); route ak-nudge.sh send kind=review board=34ca346; attempt 1.
- 2026-12-04T16:53:57Z notify result: queued (watcher live), message 47E2055F-5BED-4DD1-9DC7-0F3B2C80CC74; delivery and acknowledgement unverified.

## Handoff
- **Candidate:** `1f5afcd` on `feat/rabdi-spike` (local worktree, not pushed: task says never push). Findings: `docs/rabdi-spike.md`; probes: `scripts/spike/`. No product code changes; `pnpm -r typecheck` green.
- **Answer:** Rabdi can NOT be indexed as is. `eth_getLogs` fails (`golemdb segment_range_of(transactions): NotImplemented`) on every block with a user write older than a ~730-830 block hot window. Blocks, txs and receipts (which carry the same event logs) read fine at any age. So: live tail via getLogs + block-and-receipt walk for history (one-off backfill ~1.8M calls, ~10 h at 50 calls/s on the public endpoint).
- **Format:** events and calldata ABI identical (our readEvents + decodeOps matched 94/94 on Rabdi). New: typeId bit 7 = indexed flag (today's decoder would drop most Rabdi attributes); no $payload/$contentType (payload is a bytes attribute); `arkiv.schema` tags.
- **Query:** Rabdi limit max 100, no payload/contentType select, NOT unimplemented, predicates on non-indexed attributes return 0 rows silently, atBlock only recent. Tiramisu rejects offset/count/ORDER BY.
- **SDK:** keep 0.8.1 for Tiramisu (unchanged); add 1.0.1 via pnpm alias for Rabdi reads only in packages/core; keep 0.8.1 expression rendering (works on Rabdi except NOT). 0.8.1 builder/getEntity fail on every Rabdi query; 1.0.1 cannot page Tiramisu.
- **Security note for T03/T07:** Rabdi key is in the URL path and viem puts the URL in error messages; must be redacted.
- **Owner gate:** this is the brief's "stop and ask" case. Options in the doc: (1) full parity with backfill (recommended), (2) from-now snapshot + tail, (3) wait for an Arkiv node fix. Estimate: T03 M, T04 L, T05 L.
- **Next action:** Orchestrator reviews, then takes the gate decision to Toby.


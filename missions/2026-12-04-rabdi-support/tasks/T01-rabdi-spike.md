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
- [ ] Probe Rabdi for every RPC call ArkivAgent makes (eth_getLogs address/topic-filtered at several spans, getBlock, getTransaction/receipt, arkiv_query old and new shapes, arkiv_getEntity, arkiv_getBlockTiming, arkiv_getEntityCount, fee history). Record what works, limits and errors.
- [ ] Compare on-chain format: entity event topics and calldata encoding on Rabdi vs Tiramisu (create a few test entities on Rabdi with a faucet-funded TESTNET key only if no activity is visible; never a real key)
- [ ] SDK strategy: can SDK 1.0.1 read Tiramisu (local `defineChain` for Tiramisu + 1.0 query against the Tiramisu node)? Or two SDK versions side by side (pnpm alias)? Or 0.8.1 with a local Rabdi chain? Recommend one, with evidence.
- [ ] Write `docs/rabdi-spike.md`: feature-by-feature matrix (indexer, decode, catalogue, Ask, pulse, financials/cost, insights) × {works / works with changes / not possible on Rabdi}, recommended architecture, effort estimate for T03–T05

## Acceptance criteria
- [ ] Findings doc on the branch; no product code changes (throwaway probe scripts under `scripts/spike/` are fine)
- [ ] A clear yes/no: "Rabdi can be indexed the way Tiramisu is" with evidence; if no, what is possible
- [ ] Stays within public-endpoint rate limits
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff


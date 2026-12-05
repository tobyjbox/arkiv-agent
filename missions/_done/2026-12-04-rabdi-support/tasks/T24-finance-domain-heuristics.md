# T24 — Finance domain heuristics: quotes, swaps, settlement (A25)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch fix/finance-domain, worktree ~/dev/worktrees/arkiv-agent-finance-domain (from main; never push)

## Inputs
- Owner (A25): "canton-venues" is finance. Anything that is data for quotes, swaps or settlement is finance.
- Code: `ARCHETYPES.finance` in packages/decode/src/purpose.ts (keyword vote, min 2 words); tests in packages/decode/test/decode.test.ts
- Watch for: price, bid, offer, order are marketplace words, so a quoting or trading project can tie with or lose to marketplace

## Milestones
- [x] Look up canton-venues' label, dataset and attribute names in the index (whichever network has it) and record why it classifies as it does today
- [x] Add quote, swap and settlement vocabulary to finance (for example quote, rfq, swap, settle, settlement, trade, fill, venue, notional, counterparty, spread, liquidity, pool), checking each word against the current catalogue so no other project changes domain by accident; list any that do in the handoff
- [x] Make canton-venues classify as finance; if the label "Finance and lending" no longer fits, propose a wider one in the handoff rather than changing ids
- [x] Gate green; handoff

## Acceptance criteria
- [x] Unit tests: canton-venues' real vocabulary gives finance; a quotes/swaps/settlement vocabulary gives finance even with price/bid/offer present; existing purpose tests still pass
- [x] Handoff lists every project whose domain changed (before → after), for both networks
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T13:39:41Z M1 to M4 done (a7edcc7). Classifier re-run over every project on both local indexes, before and after; 2 Tiramisu and 16 Rabdi projects change domain (listed in the handoff). Vitest 773/773, typecheck, build green; full e2e 53/53. No Arkiv friction found.

## Handoff
**Why canton-venues was unclear** (it is on Tiramisu; label project). Its vocabulary is: canton-venues, execution, kind, project, schema, src_sha256, t, quotecheck. None of those words was in any archetype, so it had 0 votes and came out "unclear". "quotecheck" is one token: `words()` splits only on non-alphanumerics and camelCase, so it never reads "quote".

**What changed** (`packages/decode/src/purpose.ts`, branch fix/finance-domain from main b872669):
- Finance gains quote, rfq, swap, settle, settlement, trade, fill, venue, execution, notional, counterparty, spread, liquidity, pool, slippage, clearing and custody. Plurals already count.
- price, bid and offer now vote for finance as well as marketplace (a word may vote for several archetypes). Distinctive words therefore decide: a quoting or trading project wins with the shared words on its side, and a shop with seller, buyer, listing or cart stays marketplace. "order" stays marketplace-only. Sharing it too sent an Ethereum RPC registry to finance via `source_order` + `execution_eligible`, so I dropped it.
- canton-venues is now finance on "execution" and "venue".
- Tests (`packages/decode/test/decode.test.ts`, +3): canton-venues' real vocabulary gives finance; quotes, swaps and settlement with price, bid, offer and seller give finance (marketplace runner-up); a shop with price and offer stays marketplace. The first two fail on the old word list. The existing purpose tests pass.

**Every project whose domain changed** (classifier re-run on each project's vocabulary, built exactly as `assembleDecode` does, on this checkout's Tiramisu and Rabdi indexes; load generators left out; unnamed wallets shortened):
- **Tiramisu** (2 of 168 projects):
  - `canton-venues` (canton-venues): unclear → finance (execution, venue)
  - `0xd25f8736…` (trade_journal): unclear → finance (price, trade)
- **Rabdi** (16 of 797 projects):
  - `crossfare` (crossfare): unclear → finance (asset, quote, venue)
  - `0x4aaa2e7d…` (hooktax.v1.pool): unclear → finance (liquidity, pool, swap)
  - `0x0f05df47…` (strike.rounds): unclear → finance (asset, price)
  - `0xc944173d…` (fairtown.v1.reputation): marketplace → finance (clearing, price)
  - `0xb547061e…` (octane.fill): unclear → finance (fill, quote)
  - `0xe5b3db4a…` (trenches.trench): game → finance (fill, pool)
  - `0xee02faa3…` (regx.action): identity → finance (asset, fill, price)
  - `0xdc19d521…` (skjol.v1.quote): agents → finance (asset, pool, quote)
  - `0xf4a08412…` (paisalink.merchants): marketplace → finance (invoice, price)
  - `0x93c3deae…` (skjol.v1.chain-event): unclear → finance (pool, settlement)
  - `0x94d3d346…` (kallr.trades): unclear → finance (asset, trade)
  - `0xa8405c56…` (kallr.trades): unclear → finance (asset, trade)
  - `0x44cec583…` (airspace.mumbai.leases): unclear → finance (lease, price)
  - `0xb491fe58…` (darktrace.lp_claims): identity → finance (pool, slippage)
  - `0x3904a0bd…` (presettle.fill.v1): marketplace → finance (fill, offer, price, quote)
  - `0x99230d72…` (web3mcp.listing): marketplace → finance (balance, price, quote, swap, trade)

- Judgement calls for the owner:
  - `trenches` (a trading competition with xp and level): game → finance, from fills and pool.
  - `fairtown` (a commodity market with a clearing price): marketplace → finance. A tie (clearing, price vs price, seller) goes to finance by the existing A-to-Z tie-break.
  - `airspace` leases: unclear → finance (lease, price). "lease" was already a finance word.
  - `skjol`, parametric shipment insurance: agents/unclear → finance, which seems right.
- I checked each new word against both catalogues. No other projects change. Words found but not deciding anything: custody (6 Tiramisu wallets), settlement (supercall), quote (stet), clearing and settle (Rabdi wallets).

**Label:** with trading in it, "Finance and lending" no longer fits. Proposed label: "Finance and trading" (or "Finance, trading and lending"). The id `finance` is unchanged and I did not change the label.

**Note for rollout:** the app reads the stored decode aggregate, so pages show the new domains only after `pnpm aggregates` reruns for each network, or the indexer's next store.

**Gates:** vitest 773/773, typecheck and build green, full e2e 53/53. No new dependencies.

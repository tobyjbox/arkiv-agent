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
- [ ] Look up canton-venues' label, dataset and attribute names in the index (whichever network has it) and record why it classifies as it does today
- [ ] Add quote, swap and settlement vocabulary to finance (for example quote, rfq, swap, settle, settlement, trade, fill, venue, notional, counterparty, spread, liquidity, pool), checking each word against the current catalogue so no other project changes domain by accident; list any that do in the handoff
- [ ] Make canton-venues classify as finance; if the label "Finance and lending" no longer fits, propose a wider one in the handoff rather than changing ids
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Unit tests: canton-venues' real vocabulary gives finance; a quotes/swaps/settlement vocabulary gives finance even with price/bid/offer present; existing purpose tests still pass
- [ ] Handoff lists every project whose domain changed (before → after), for both networks
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

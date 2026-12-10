# PLAN — 2026-12-10-rabdi-receipt-skip

## Research (orchestrator, 2026-12-10T11:41:30Z)
- Rabdi history has no usable eth_getLogs (F01, F09, F12) and no bulk receipt read (F19), so `packages/indexer/src/walk.ts` reads every block with transactions, then one `eth_getTransactionReceipt` per non-housekeeping transaction. Receipt calls were ~80% of calls in the T09 sample (blocks 300,000-309,999: 10,000 block calls, 39,036 receipt calls).
- The import is budget-bound, not throttled: no 429s at 550 calls/s; measured limits keyed 500/s, public 200/s (`docs/rabdi-rate-spike.md`).
- `getBlock` already returns the block's `logsBloom`. A bloom has no false negatives: if it does not contain the registry address (and the entity event topics), no receipt in that block can carry a registry log, so its receipts can be skipped safely.

## Scope
Skip receipt reads for blocks whose bloom rules out registry logs; optionally narrow to the event topics too. Same events out, fewer calls, measured.

## Non-goals
Anything needing Arkiv changes; extra access keys; changing the lane budgets in code; Tiramisu.

## Tasks
- T01 (Coder, standard): bloom-based receipt skip in the Rabdi walk; equivalence test on a fixed range; before/after calls and blocks/s.

## Done criteria
- Identical events and inputs on a fixed Rabdi range (at least 10,000 blocks incl. 300,000-309,999) with and without the skip.
- Calls per 10,000 blocks and blocks/s, before and after, in `docs/perf/`; the saving stated plainly (even if small).
- Unit, typecheck, build at baseline; `arkiv/arkiv-feedback.md` updated if anything new is found; merged and pushed with hygiene.

Approval: owner in chat, 2026-12-10T11:41:30Z ("for the speedups lets do 1 and 2 as you suggest").

## Amendments

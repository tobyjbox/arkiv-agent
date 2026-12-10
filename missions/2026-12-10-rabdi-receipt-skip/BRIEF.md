# BRIEF — 2026-12-10-rabdi-receipt-skip

## Owner's words (verbatim, chat, 2026-12-10)
> ok without a change on the arkiv side, can we increase the throughput of the rabdi import ?
> for the speedups lets do 1 and 2 as you suggest.

## Context and Q&A (orchestrator, 2026-12-10T11:41:30Z)
- Orchestrator's options: (1) raise the Rabdi lane budgets toward the measured limits (env only); (2) Coder task: skip receipt reads for blocks whose header logsBloom shows no registry log, measured before and after; (3) a second access key (not recommended). Owner chose 1 and 2.
- Option 1 applied by the orchestrator at 2026-12-10T11:41:30Z on the running full re-import: ARKIV_RABDI_KEYED_RPS=480, ARKIV_RABDI_PUBLIC_RPS=190 (670 calls/s, was 550). This mission is option 2.

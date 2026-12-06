# T09 — Rabdi history replay spike (A42)

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch spike/rabdi-replay, worktree ~/dev/worktrees/arkiv-agent-rabdi-replay (scripts under scripts/spike/ only; no product code; never push)

## Inputs
- docs/performance-followups-2026-12-06.md, Rabdi history replay section: a 10,000-block replay made 10,000 block calls and 10,572 receipt calls; halving receipt calls removes about 26% of RPC calls; input reuse already shipped (about 1.4%).
- Rabdi endpoint and key handling: packages/core (key only inside fetchFn; never log it). Rate limits from the Rabdi T08 spike.

## Milestones
- [x] Which documented bulk or historical reads the Rabdi endpoint supports (for example eth_getBlockReceipts, eth_getLogs with address filter over a range, Arkiv-specific methods), with evidence; earlier Rabdi refused unfiltered eth_getLogs ranges
- [ ] Paired replay on the same confirmed range (at least 10,000 blocks), current method vs the best supported alternative, same rate limits: request counts, wall time, retries
- [ ] Equivalence: identical events, state and decoded records between the two runs
- [ ] Recommendation for the owner (adopt, try again later, or drop), with numbers. No product code changes

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06T12:33:34Z M1 done (scripts/spike/bulkprobe.py, getlogsrepeat.py). Rabdi, public and keyed: rpc_modules, eth_getBlockReceipts, debug_getRawReceipts, trace_block, parity_getBlockReceipts, ots_*, eth_newFilter all -32601 (not available). arkiv_getBlockTiming and arkiv_getEntityCount answer but are not history reads. eth_getLogs (address filter, no filter, blockHash, ranges) on old blocks that hold a user write: mostly -32603 `golemdb segment_range_of(transactions): NotImplemented`; blocks with no user write and the hot window answer. Some old write blocks answer some of the time, on either endpoint, with no clear trigger (one backend's cache?). No documented bulk or historical read exists; the only candidate is per-block eth_getLogs with a receipt fallback ("hybrid"). Registry address is 0x44…44.

## Handoff

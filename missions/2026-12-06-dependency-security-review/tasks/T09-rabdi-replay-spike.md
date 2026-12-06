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
- [x] Paired replay on the same confirmed range (at least 10,000 blocks), current method vs the best supported alternative, same rate limits: request counts, wall time, retries
- [x] Equivalence: identical events, state and decoded records between the two runs
- [x] Recommendation for the owner (adopt, try again later, or drop), with numbers. No product code changes

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06T12:33:34Z M1 done (scripts/spike/bulkprobe.py, getlogsrepeat.py). Rabdi, public and keyed: rpc_modules, eth_getBlockReceipts, debug_getRawReceipts, trace_block, parity_getBlockReceipts, ots_*, eth_newFilter all -32601 (not available). arkiv_getBlockTiming and arkiv_getEntityCount answer but are not history reads. eth_getLogs (address filter, no filter, blockHash, ranges) on old blocks that hold a user write: mostly -32603 `golemdb segment_range_of(transactions): NotImplemented`; blocks with no user write and the hot window answer. Some old write blocks answer some of the time, on either endpoint, with no clear trigger (one backend's cache?). No documented bulk or historical read exists; the only candidate is per-block eth_getLogs with a receipt fallback ("hybrid"). Registry address is 0x44…44.
- 2026-12-06T12:43:26Z M2–M4 done (scripts/spike/replay.py). Range 300,000–309,999 (one of the busiest; 9,824 blocks with a user tx), keyed lane at 400 calls/s, batches of 20, both methods. Walk: 49,036 calls (10,000 blocks + 39,036 receipts), 123.0 s, 0 retries. Hybrid (per-block getLogs, receipt fallback): 54,521–54,605 calls, 136.9–137.1 s, 0 retries, getLogs answered 1,067–1,130 of 9,824 blocks across three runs, cold or warm. Equivalence: 159,852 registry logs, byte-identical between the two methods (sorted by block and logIndex); 40,066 create events = 40,066 Entity rows created in that range in a sqlite3 .backup copy of the QA Rabdi index. F19 added.

## Handoff
**Recommendation: drop for now; ask Arkiv for `eth_getBlockReceipts`.**
- Rabdi serves no documented bulk or historical read (M1). The only possible substitute, per-block `eth_getLogs` with a receipt fallback, answers on about 11% of old write blocks, and not reliably. It costs 11% more calls (54.5k vs 49.0k) and 11% more wall time (137 s vs 123 s) for identical results.
- On this range receipts are 80% of calls (39,036 of 49,036), not the ~51% the earlier slice suggested: heavy blocks average 4 user txs.
- If Arkiv ships `eth_getBlockReceipts`, the same replay would need about 19,800 calls (10,000 blocks + 9,824 receipt calls), about 60% fewer. That is the change worth waiting for (F19). Re-run `scripts/spike/bulkprobe.py <old block> keyed` to check; `replay.py` then needs a third mode.
- No product code changed. Scripts: scripts/spike/bulkprobe.py, getlogsrepeat.py, replay.py. Run data stays outside git (.spike-data/, excluded).

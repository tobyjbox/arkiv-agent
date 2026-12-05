# T21 — Rabdi Ask paging, 429 and unreachable states (T06 Q7, Q8, Q9)

- **Persona:** coder2 (reassigned from coder, T18 done)
- **Model tier:** fast
- **Depends on:** — (QA findings from T06; base: main, current tip)
- **Workspace:** branch fix/rabdi-ask-errors, worktree ~/dev/worktrees/arkiv-agent-rabdi-ask-errors (from main; never push)

## Inputs
- T06 QA handoff (`tasks/T06-qa.md`, Handoff section, "Findings (reproduction)"): each finding below has its repro there
- Q7 (low): Rabdi Ask pages in 50s, spec says 100s (design/08 l.192, check 17); also note the 9.7 s second page
- Q8 (medium): 429 copy hard-coded in packages/ask/src/run-rabdi.ts:5: honour Retry-After, don't say "public" when keyed, show a countdown, keep Retry locked until the wait ends (design/08 check 20)
- Q9 (low): unreachable endpoint shows "fetch failed"; show "Can't reach Rabdi · Retry" (design/08 check 21)

## Milestones
- [x] Fix each finding listed above, with a test that fails before and passes after
- [x] Re-run each finding's repro from the T06 handoff and record the result
- [x] Gate green; handoff

## Acceptance criteria
- [x] pnpm test, typecheck, build green; e2e no worse than main (46/46 per T06)
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:21:21Z M1 to M3 done (d4c7d12). Q7, Q8, Q9 fixed with tests (5 of 7 new tests fail on the old code); repros re-run; vitest 747/747, typecheck, build green; full e2e 46/46 on port 3138. Arkiv feedback F14 (Rabdi offset page 2 ~20× slower).

## Handoff
**What changed** (branch fix/rabdi-ask-errors, from main 6db2351):
- **Q7** `packages/ask/src/run-rabdi.ts`: a plan with the default limit (`MAX_RESULTS`, "no number asked for") reads Rabdi's full 100-row page; a smaller asked-for limit is kept. Results say "Showing first 100, more available" and Load more adds 100. Edge: a question asking for exactly 50 or more now gets 100 per page.
- **Q8** `run.ts` adds `RunError.retryAfterS`, the kind `unreachable`, and `retryAfterSeconds()` (seconds or HTTP date, capped at 1 h). `run-rabdi.ts`:
  - takes the wait from Retry-After, or 20 s if there is none;
  - answers on the first 429 rather than after the RPC transport's own Retry-After retry, which held each 429 for 7 s or more;
  - says "Rabdi's public endpoint is rate limiting requests." only with no `ARKIV_RABDI_ACCESS_KEY`, and "Rabdi is rate limiting requests from this app's access key." with one. The route passes only whether a key is set.
  - In the UI, `results.tsx` RunFailure shows a warn tint and a live "Try again in N s." countdown. Retry reads "Retry in N s" and stays disabled until the wait ends, then "You can try again now." The announcement gives the wait.
- **Q9** `run-rabdi.ts`: when the node never answered (no HTTP response) and the error is a connection failure (fetch failed, ECONNREFUSED, ENOTFOUND, …), the run returns `unreachable` with "Can't reach Rabdi's node right now." (design/08 Ask row) and Retry. A node that answered and then erred stays `rpc`.
- Tests in `packages/ask/src/run-rabdi.test.ts`: page size, Retry-After and wording, the 20 s default and HTTP date, answering on the first 429, unreachable vs rpc. Against the old `run-rabdi.ts`/`run.ts`, 4 of the first 6 failed: the page, the two 429 tests and unreachable. The early-429 test was added after the timing finding.

**Repros re-run** (built app on :3138, Rabdi, "vyomanaut-demo audit batches"):
- Q7, real Rabdi node: page 1 has 100 rows (0.46 s on the node), and Load more gives another 100. Page 2 still takes 9.65 s inside the node's `arkiv_query` with `offset: 0x64`. That is node-side and logged as Arkiv feedback F14.
- Q8, stub returning 429 with `Retry-After: 7`: "Rabdi is rate limiting requests from this app's access key. Try again in 6 s." with Retry disabled; after 7 s it reads "You can try again now." and Retry is enabled. A warm 429 now returns in 6 ms; before it took 11 to 29 s.
- Q9, `ARKIV_RABDI_RPC_URL=http://127.0.0.1:9`: "Can't reach Rabdi's node right now. … Retry". No "fetch failed" and no URL in the page.

**Gates:** vitest 747/747, typecheck and build green, full e2e 46/46 (T06's baseline on this base). No new dependencies.

**Not done / limits:**
- Check 20's and 21's sync-indicator parts ("Rate limited · retrying in N s", "Can't reach Rabdi · Retry" in the top bar) are indexer and live-feed states, outside Ask, and not touched here. T06 had also left them untested.
- Tiramisu's Ask (`run.ts`) still has its own fixed 429 text and the transport retry delay. It was out of scope, but it is the same pattern if wanted.
- The keyed wording could not be seen without a key here, because this checkout has one; the unit test covers the public wording.

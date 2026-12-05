# T08 — Rabdi access key and rate-limit spike

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-rate, branch feat/rabdi-rate (from main; never push)
- **Inputs:** A08 (owner request); `docs/rabdi-spike.md` § Rate limits and § Cost of a full Rabdi backfill (public: `RateLimit: limit=2000`, ~10 s window, ~200 calls/s; one unit per call, batches count per call); `scripts/spike/` helpers; the owner's key in the repo-root `.env` as `ARKIV_RABDI_ACCESS_KEY` (symlink the main checkout's `.env` into the worktree; never copy it)

## Key handling (hard rules)
- The key goes in the RPC URL path: `https://rpc.rabdi.db-chain.testnet.arkiv.network/<key>`. Read it from the environment only.
- Never print, log, commit or write the key or the keyed URL anywhere: redact it as `<key>` in every output, error text, doc and task file. Check the diff with grep for the key before each commit.

## Milestones
- [x] Key works: chain id, head, a history read (block + receipt) and an `arkiv_query` through the keyed URL; record the rate-limit headers it returns (`RateLimit`, `RateLimit-Policy`, `Arkiv-Cost`, anything else) next to the public endpoint's
- [x] Keyed rate limit: ramp request rate in steps (e.g. 50, 100, 200, 400 calls/s, single calls and 20-call batches, the backfill's call mix: `getBlockByNumber(full)` + receipts) until the first 429; stop the step at the first 429 and honour `Retry-After`/reset. Report sustained calls/s, window, whether batches cost per call, and errors other than 429
- [x] Parallel public + keyed: run the backfill mix against both endpoints at once, each at its own measured safe rate, for a few minutes. Does either budget shrink when both are used (shared per IP, per key, or separate)? Combined sustained calls/s vs keyed alone
- [x] Terms check: read https://arkiv.network/terms (and the access-keys page) for anything on rate limits, multiple endpoints or keys; quote the relevant clause (≤15 words) or say none found
- [x] Write `docs/rabdi-rate-spike.md`: tables above, recommended backfill concurrency and rate for T04 (keyed only vs keyed + public), revised full-backfill time (docs/rabdi-spike.md said ~1.8M calls), and any Arkiv friction to `arkiv/arkiv-feedback.md`

## Acceptance criteria
- [x] Bounded load: each step at most ~60 s, stop on the first 429 or 5xx burst, total spike well under 30 min of traffic; never hammer the public endpoint past its documented ~200/s
- [x] Key never appears in any file, commit, log line or message (grep the diff for it before every commit)
- [x] No product code changes; probe scripts under `scripts/spike/` read the key from env
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:14:38Z M1-M5 done (QA_claude-code_opus-5.5-low). ~7 min of traffic in total; each run stopped at its first 429; the public endpoint never ran above 150 calls/s.
- 2026-12-04T17:14:56Z notify intent: key 2026-12-04-rabdi-support:T08@142127c6251cf6ea23238b5435abab7b82f286a7:review, to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge (mission notify=nudge).
- 2026-12-04T17:14:59Z notify result: queued (ak-nudge, live watcher), message 30166EEB; delivery not confirmed.

## Handoff
- Branch feat/rabdi-rate (local, not pushed). Files: `docs/rabdi-rate-spike.md`, `scripts/spike/ratekey.py`, `arkiv/arkiv-feedback.md` F08 (renumbered at merge). No product code changes.
- Keyed: `RateLimit: limit=5000, reset=10` = 500 calls/s (public 2000 = 200/s). Batches cost per call. A 429 carries `Retry-After`. Keyed adds `Arkiv-Quota-Used-Percent` (stayed at 1).
- Public and keyed budgets are separate: 400 + 150 = 550 calls/s for 60 s with no 429.
- Terms: nothing on multiple keys or endpoints; the general rate-limit and suspension rights apply (§3.5, §14.2).
- For T04: keyed only, 20-call batches, 400 calls/s, honour `Retry-After`. Full backfill ~75 min (keyed + public ~55 min, not recommended).
- Key grep of the diff: clean.

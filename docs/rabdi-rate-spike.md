# Rabdi access key and rate limits (T08 spike)

Measured 2026-12-04 against `https://rpc.rabdi.db-chain.testnet.arkiv.network` (public) and the same
host with the owner's access key in the path (keyed, shown as `/<key>`). Probe:
`scripts/spike/ratekey.py` (reads `ARKIV_RABDI_ACCESS_KEY` from the environment and redacts it).
About 7 minutes of traffic in total. Cloudflare rejects Python's default user agent (`error code: 1010`),
so the probe sends its own.

## Key works

| Call | Public | Keyed |
|---|---|---|
| `eth_chainId` | 200, `0x76edaf` | 200, `0x76edaf` |
| `eth_blockNumber` | 200 | 200 |
| `eth_getBlockByNumber(full)` + `eth_getTransactionReceipt` | 200 | 200 |
| `arkiv_query` (`$expiresAt > u64(head)`, limit 2) | 200, 2 rows, `Arkiv-Cost: 10` | 200, 2 rows, `Arkiv-Cost: 10` |
| `RateLimit` header | `limit=2000, remaining=…, reset=10` | `limit=5000, remaining=…, reset=10` |
| Other limit headers | none | `Arkiv-Quota-Used-Percent: 1` (unchanged through the spike) |

No `RateLimit-Policy` header on either endpoint. A 429 carries `Retry-After` equal to the seconds left
in the window.

## Keyed rate limit

Fixed window: **5000 calls per 10 s = 500 calls/s** (public: 2000 per 10 s = 200 calls/s).
Batches cost one unit per call inside the batch.

| Step (30 s max) | Target calls/s | Achieved | Result |
|---|---|---|---|
| single calls | 100 / 300 / 450 / 600 | 100 / 299 / 358 / 376 | no 429 (client-bound above ~370/s) |
| 20-call batches | 400 | 400 | 30 s, no 429, `remaining` low point ~1000 |
| 20-call batches | 800 | 791 | 429 at 6.2 s after 247 batches (4940 calls) |
| 20-call batches | 1600 | 1547 | 429 at 3.1 s, again after 4940 calls |
| 20-call batches | 3200 | 2957 | 429 at 1.6 s, again after 4940 calls |

Each run stopped at the first 429. 247 × 20 = 4940 calls, just under the 5000 budget, so **batches are
charged per call**. No errors other than 429.

Unexplained: during single-call runs `remaining` stayed near 4980 even at 300 calls/s. Single calls
may be counted differently, but don't rely on that. Budget by calls.

## Public and keyed in parallel

Both ran at the same time for 60 s with 20-call batches: keyed at 400 calls/s and public at 150 calls/s.
Both held their target with no 429 (**550 calls/s combined**). Each endpoint's `remaining` matched what
it shows when run alone. **The budgets are separate** (per key vs per anonymous IP). Neither shrank
when both were used.

## Terms

The Terms of Use (v1.2, 22 Oct 2026) say nothing on multiple endpoints, multiple keys or bulk
access. They reserve the right to "refuse, limit, condition, meter, rate-limit or revoke access"
(§3.5), and to restrict access that "threatens the security, integrity, availability" (§14.2). The licence
covers "internal development, testing and evaluation purposes" (§7.2). The access-keys page
(hub.arkiv.network/access-keys) promises "elevated rate limits" but shows no numbers.
`Arkiv-Quota-Used-Percent` points to a longer-term key quota that nothing documents.

## Recommendation for T04

- **Keyed only (recommended):** 20-call batches at **400 calls/s** (80% of the window), about 20
  batches in flight. On a 429, sleep `Retry-After` and keep going. Watch `Arkiv-Quota-Used-Percent`
  and slow down if it climbs. Full backfill of ~1.8M calls (docs/rabdi-spike.md): **~75 min**.
- **Keyed + public:** add the public endpoint at 150 calls/s for 550 calls/s: **~55 min**. That saves
  about 20 minutes, but it uses two budgets and two failure modes, and §3.5/§14.2 could treat it as
  working around limits. Not worth it for a one-off, resumable backfill.
- The live tail is well under 1 call/s, so either endpoint works. Keep the key out of logs (F05).

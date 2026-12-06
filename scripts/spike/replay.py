"""T09 spike: paired Rabdi history replay on one confirmed range, same rate limit for both methods.

  python3 replay.py <walk|hybrid> <from> <to> <calls_per_s> <out.jsonl>

walk   = today's walkEvents: eth_getBlockByNumber(full) x blocks, eth_getTransactionReceipt for every
         non-housekeeping tx; JSON-RPC batches of 20 (WALK_BATCH).
hybrid = best alternative found in milestone 1: same blocks, then eth_getLogs{blockHash} per block that
         has a non-housekeeping tx; a block whose getLogs hits the history gap falls back to receipts.
Writes registry logs (successful txs only) as JSONL. Keyed lane only; key redacted. A 429, 5xx or
transport error is retried with backoff and counted.
"""
import json, os, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://rpc.rabdi.db-chain.testnet.arkiv.network"
KEY = os.environ.get("ARKIV_RABDI_ACCESS_KEY") or sys.exit("ARKIV_RABDI_ACCESS_KEY not set")
URL = f"{BASE}/{KEY}"
REG = "0x4400000000000000000000000000000000000044"
EXECUTE = "0x"  # housekeeping: execute([]) to the registry; detected by calldata length below
BATCH = 20
red = lambda s: str(s).replace(KEY, "<key>")

mode, lo, hi, cps, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
stats = {"calls": 0, "http": 0, "retries": 0, "by_method": {}, "gap_fallbacks": 0}
next_at = [time.monotonic()]
import threading; lock = threading.Lock()


def throttle(cost):
    with lock:
        now = time.monotonic(); at = max(now, next_at[0]); next_at[0] = at + cost / cps
    if at > now: time.sleep(at - now)


def batch(calls):
    """One JSON-RPC batch; returns results in order (error objects kept). Retries whole batch on 429/5xx/transport."""
    body = json.dumps([{"jsonrpc": "2.0", "id": i, "method": m, "params": p} for i, (m, p) in enumerate(calls)]).encode()
    for attempt in range(8):
        throttle(len(calls))
        with lock:
            stats["calls"] += len(calls); stats["http"] += 1
            for m, _ in calls: stats["by_method"][m] = stats["by_method"].get(m, 0) + 1
        try:
            req = urllib.request.Request(URL, body, {"content-type": "application/json", "user-agent": "arkiv-agent-spike/1"})
            with urllib.request.urlopen(req, timeout=60) as r:
                res = sorted(json.loads(r.read()), key=lambda x: x["id"])
            bad = [x for x in res if "error" in x and "NotImplemented" not in x["error"].get("message", "")]
            if not bad: return res
            err = red(bad[0]["error"])[:120]
        except urllib.error.HTTPError as e:
            err = f"http {e.code}"
        except Exception as e:
            err = red(e)[:120]
        with lock: stats["retries"] += 1
        print("retry", attempt, err, file=sys.stderr); time.sleep(min(8, 0.5 * 2 ** attempt))
    sys.exit(f"gave up: {err}")


def chunks(xs, n): return [xs[i:i + n] for i in range(0, len(xs), n)]


def housekeeping(tx):  # execute([]) to the registry: selector + empty array, no ops
    return (tx.get("to") or "").lower() == REG and len(tx["input"]) <= 2 + 2 * (4 + 32 + 32)


def run_all(groups, pool):
    return [r for part in pool.map(batch, groups) for r in part]


def norm(l):
    return {"block": int(l["blockNumber"], 16), "logIndex": int(l["logIndex"], 16), "tx": l["transactionHash"],
            "topics": l["topics"], "data": l["data"]}


t0 = time.monotonic()
with ThreadPoolExecutor(16) as pool:
    nums = list(range(lo, hi + 1))
    blocks = [r["result"] for r in run_all([[("eth_getBlockByNumber", [hex(n), True]) for n in part] for part in chunks(nums, BATCH)], pool)]
    user = {b["hash"]: [t for t in b["transactions"] if not housekeeping(t)] for b in blocks}
    user = {h: txs for h, txs in user.items() if txs}
    logs, receipt_txs = [], []
    if mode == "walk":
        receipt_txs = [t["hash"] for txs in user.values() for t in txs]
    else:
        hashes = list(user)
        res = run_all([[("eth_getLogs", [{"blockHash": h}]) for h in part] for part in chunks(hashes, BATCH)], pool)
        for h, r in zip(hashes, res):
            if "result" in r:
                ok = {x["transactionHash"] for x in r["result"]}
                logs += [x for x in r["result"] if x["address"].lower() == REG]
                # getLogs has no status: a reverted tx emits no logs, so absence == reverted or no-op; same as receipts
            else:
                stats["gap_fallbacks"] += 1; receipt_txs += [t["hash"] for t in user[h]]
    for r in run_all([[("eth_getTransactionReceipt", [h]) for h in part] for part in chunks(receipt_txs, BATCH)], pool):
        rc = r["result"]
        if rc["status"] == "0x1": logs += [x for x in rc["logs"] if x["address"].lower() == REG]
wall = time.monotonic() - t0
rows = sorted((norm(l) for l in logs), key=lambda x: (x["block"], x["logIndex"]))
with open(out, "w") as f:
    for r in rows: f.write(json.dumps(r) + "\n")
print(json.dumps({"mode": mode, "range": [lo, hi], "cps": cps, "wall_s": round(wall, 1), "blocks": len(nums),
                  "blocks_with_user_tx": len(user), "receipts": len(receipt_txs), "logs": len(rows), **stats}))

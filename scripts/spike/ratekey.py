"""T08 spike: Rabdi keyed vs public rate limits. Key read from ARKIV_RABDI_ACCESS_KEY, always redacted.

  python3 ratekey.py info <keyed|public>
  python3 ratekey.py ramp <keyed|public> <calls_per_s> <batch> <seconds>
  python3 ratekey.py both <keyed_cps> <public_cps> <batch> <seconds>
Stops a run at the first 429 or at 5 consecutive 5xx/transport errors.
"""
import json, os, random, sys, threading, time, urllib.error, urllib.request
from collections import Counter

BASE = "https://rpc.rabdi.db-chain.testnet.arkiv.network"
KEY = os.environ.get("ARKIV_RABDI_ACCESS_KEY", "")
WATCH = ("ratelimit", "ratelimit-policy", "arkiv-cost", "retry-after", "x-ratelimit", "arkiv-quota")


def url(ep):
    if ep == "public":
        return BASE
    if not KEY:
        sys.exit("ARKIV_RABDI_ACCESS_KEY not set")
    return f"{BASE}/{KEY}"


def red(s):
    return str(s).replace(KEY, "<key>") if KEY else str(s)


def post(ep, body):
    req = urllib.request.Request(url(ep), json.dumps(body).encode(), {"content-type": "application/json", "user-agent": "arkiv-agent-spike/1"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, dict(r.headers), json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers or {}), red(e.read()[:200])
    except Exception as e:  # transport error: keep the message, never the URL
        return 0, {}, red(e)


def call(m, p, i=1):
    return {"jsonrpc": "2.0", "id": i, "method": m, "params": p}


def limits(h):
    return {k: v for k, v in h.items() if k.lower().startswith(WATCH)}


def info(ep):
    st, h, r = post(ep, call("eth_chainId", []))
    print("chainId", st, r.get("result") if isinstance(r, dict) else r, limits(h))
    st, h, r = post(ep, call("eth_blockNumber", []))
    head = int(r["result"], 16)
    print("head", st, head, limits(h))
    for n in range(head - 200, 0, -1):  # newest block with a tx, then its receipt
        st, h, r = post(ep, call("eth_getBlockByNumber", [hex(n), True]))
        txs = r["result"]["transactions"]
        if txs:
            print("block", n, st, len(txs), "txs", limits(h))
            st, h, r = post(ep, call("eth_getTransactionReceipt", [txs[0]["hash"]]))
            print("receipt", st, r["result"]["status"], len(r["result"]["logs"]), "logs", limits(h))
            break
    q = f"$expiresAt > u64({head})"
    st, h, r = post(ep, call("arkiv_query", [q, {"select": {"key": True}, "limit": hex(2)}]))
    print("arkiv_query", st, len(r["result"]["data"]) if isinstance(r, dict) and "result" in r else red(r), limits(h))
    print("all headers:", sorted(h))


def mix(head, n):
    """Backfill call mix: one full block, then receipts for its txs (eth_getBlockReceipts is absent)."""
    blk = random.randint(1, head)
    calls = [call("eth_getBlockByNumber", [hex(blk), True], 0)]
    calls += [call("eth_getTransactionReceipt", ["0x" + "%064x" % random.getrandbits(256)], i) for i in range(1, n)]
    return calls  # random hashes return null at the same cost: what we measure is admission, not data


def run(ep, cps, batch, secs, out, stop):
    head = int(post(ep, call("eth_blockNumber", []))[2]["result"], 16)
    per = batch / cps  # seconds between requests to hold cps calls/s
    stats, bad, t0, nxt = Counter(), 0, time.time(), time.time()
    lock = threading.Lock()

    def one():
        nonlocal bad
        body = mix(head, batch) if batch > 1 else call("eth_getBlockByNumber", [hex(random.randint(1, head)), True])
        st, h, r = post(ep, body)
        with lock:
            stats[st] += 1
            stats["calls_ok"] += batch if st == 200 else 0
            if st == 429:
                stats["first429_s"] = stats["first429_s"] or round(time.time() - t0, 1)
                stats["h429"] = limits(h)
                stop.set()
            elif st != 200:
                bad += 1
                stats["err"] = red(r)[:120]
                if bad >= 5:
                    stop.set()
            else:
                bad = 0
                stats["last_h"] = limits(h)

    threads = []
    while time.time() - t0 < secs and not stop.is_set():
        th = threading.Thread(target=one)
        th.start()
        threads.append(th)
        nxt += per
        time.sleep(max(0, nxt - time.time()))
        threads = [t for t in threads if t.is_alive()]
        if len(threads) > 400:
            stats["backlog"] = True
            stop.set()
    for t in threads:
        t.join()
    el = time.time() - t0
    out[ep] = dict(stats, ep=ep, target=cps, batch=batch, secs=round(el, 1), achieved=round(stats["calls_ok"] / el, 1))
    print(json.dumps(out[ep], default=str))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "info":
        info(a[1])
    elif a[0] == "ramp":
        run(a[1], float(a[2]), int(a[3]), min(float(a[4]), 60), {}, threading.Event())
    elif a[0] == "both":
        out, ts = {}, []
        for ep, cps in (("keyed", a[1]), ("public", a[2])):
            ts.append(threading.Thread(target=run, args=(ep, float(cps), int(a[3]), min(float(a[4]), 180), out, threading.Event())))
        [t.start() for t in ts]
        [t.join() for t in ts]

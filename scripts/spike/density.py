import sys; sys.path.insert(0, sys.argv[1]); from probe import *
# Sample block tx counts in a few regions (batched, 20 per call) to size a history walk.
def batch(calls):
    time.sleep(0.5)
    body = json.dumps([{"jsonrpc": "2.0", "id": i, "method": m, "params": p} for i, (m, p) in enumerate(calls)]).encode()
    req = urllib.request.Request(URLS["rabdi"], body, {"content-type": "application/json", "user-agent": "spike-probe"})
    with urllib.request.urlopen(req, timeout=90) as r: return sorted(json.loads(r.read()), key=lambda x: x["id"])
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16)
sample_tx = None
for start in [1000, 200000, 700000, 1200000, H - 2400]:
    counts = []; to_registry = 0; other = 0
    for s in range(start, start + 400, 20):
        for r in batch([("eth_getBlockByNumber", [hex(b), True]) for b in range(s, s + 20)]):
            txs = r["result"]["transactions"]; counts.append(len(txs))
            for t in txs:
                if (t.get("to") or "").lower() == A: to_registry += 1
                else: other += 1
                if sample_tx is None and len(t["input"]) == 138: sample_tx = t
    multi = sum(1 for c in counts if c >= 2)
    print(f"blocks {start}..{start+399}: txs {sum(counts)} (registry {to_registry}, other {other}), empty {counts.count(0)}, multi-tx {multi} ({100*multi/len(counts):.0f}%)")
if sample_tx: print("68-byte tx sample: to", sample_tx["to"], "from", sample_tx["from"], "input", sample_tx["input"][:80])

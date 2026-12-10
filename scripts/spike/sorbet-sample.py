# Throwaway (T08, sorbet-support): pull a real sample of Sorbet's genesis-seeded rows to a JSONL file.
# Usage: python3 scripts/spike/sorbet-sample.py <out.jsonl> [pages=50] [query]   (200 rows a page, paced)
import json, sys, time, urllib.request
URL = "https://rpc.sorbet.db-chain.testnet.arkiv.network"
def rpc(method, params):
    time.sleep(0.1)
    req = urllib.request.Request(URL, json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(), {"content-type": "application/json", "user-agent": "spike-probe"})
    with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read())
out, pages = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 50
query = sys.argv[3] if len(sys.argv) > 3 else "$createdAt = u64(0)"
head = int(rpc("eth_blockNumber", [])["result"], 16)
select = {k: True for k in ("key", "owner", "creator", "createdAt", "updatedAt", "expiresAt", "creationFlags", "attributes", "payload", "contentType")}
cur, rows, t0 = None, 0, time.time()
with open(out, "w") as f:
    for _ in range(pages):
        d = rpc("arkiv_query", [query, {"select": select, "limit": "0xc8", "atBlock": hex(head - 10), **({"cursor": cur} if cur else {})}])
        if "error" in d: print(json.dumps(d["error"])); break
        for r in d["result"]["data"]: f.write(json.dumps(r) + "\n")
        rows += len(d["result"]["data"]); cur = d["result"].get("cursor")
        if not cur: break
print(json.dumps({"rows": rows, "seconds": round(time.time() - t0, 1), "atBlock": head - 10}))

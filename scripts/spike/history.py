import sys; sys.path.insert(0, sys.argv[1]); from probe import *
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16); print("head", H)
b = 700007; blk = rpc("rabdi", "eth_getBlockByNumber", [hex(b), False])["result"]
d = rpc("rabdi", "eth_getLogs", [{"address": A, "blockHash": blk["hash"]}])
print("old multi-tx block by blockHash:", ("ok %d logs" % len(d["result"])) if ok(d) else d["error"]["message"])
d = rpc("rabdi", "eth_getLogs", [{"address": A, "fromBlock": hex(b), "toBlock": hex(b), "topics": [["0xe986ee220b2d7947a009d9389d8400b2ac82d3b430a9f72700a0975d3d5a34fe"]]}])
print("old multi-tx block with topic filter:", ("ok %d" % len(d["result"])) if ok(d) else d["error"]["message"])
d = rpc("rabdi", "arkiv_query", [f"$expiresAt > u64({H})", {"select": {"key": True}, "limit": hex(1), "atBlock": hex(H - 2000)}])
print("atBlock error data:", json.dumps(d.get("error", {}).get("data"))[:300])
# Hot window for getLogs: deepest multi-tx block that still reads, stepping back from head.
deep = None
for back in range(100, 20001, 100):
    blk = rpc("rabdi", "eth_getBlockByNumber", [hex(H - back), False], pace=0.3)["result"]
    if len(blk["transactions"]) < 2: continue
    d = logs("rabdi", H - back, H - back)
    if not ok(d): print("first failing multi-tx block: head -", back); break
    deep = back
print("deepest multi-tx block read ok: head -", deep)
# Batch requests
body = json.dumps([{"jsonrpc": "2.0", "id": i, "method": "eth_getBlockByNumber", "params": [hex(b + i), False]} for i in range(10)]).encode()
req = urllib.request.Request(URLS["rabdi"], body, {"content-type": "application/json", "user-agent": "spike-probe"})
try:
    with urllib.request.urlopen(req, timeout=60) as r: res = json.loads(r.read()); print("batch of 10:", type(res).__name__, len(res) if isinstance(res, list) else str(res)[:200])
except urllib.error.HTTPError as e: print("batch HTTP", e.code, e.read()[:200])

# Throwaway spike helper: paced JSON-RPC calls (stdlib only). Not product code.
import json, sys, time, urllib.request
URLS = {"rabdi": "https://rpc.rabdi.db-chain.testnet.arkiv.network", "tiramisu": "https://rpc.tiramisu.db-chain.testnet.arkiv.network"}
A = "0x4400000000000000000000000000000000000044"
_last = [0.0]
def rpc(net, method, params, pace=0.7):
    wait = _last[0] + pace - time.time()
    if wait > 0: time.sleep(wait)
    _last[0] = time.time()
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(URLS[net], body, {"content-type": "application/json", "user-agent": "spike-probe"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r: d = json.loads(r.read())
    except urllib.error.HTTPError as e: return {"error": {"http": e.code, "message": e.read()[:200].decode(errors="replace")}}
    return d
def logs(net, a, b, **f):
    return rpc(net, "eth_getLogs", [{"address": A, "fromBlock": hex(a), "toBlock": hex(b), **f}])
def ok(d): return "result" in d

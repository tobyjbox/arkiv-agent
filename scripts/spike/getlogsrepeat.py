"""T09: repeat getLogs shapes on old blocks, public vs keyed, to separate support from flakiness. Key redacted."""
import json, os, sys, time, urllib.request
BASE = "https://rpc.rabdi.db-chain.testnet.arkiv.network"; KEY = os.environ.get("ARKIV_RABDI_ACCESS_KEY", "")
REG = "0x4400000000000000000000000000000000000044"
def rpc(url, m, p):
    req = urllib.request.Request(url, json.dumps({"jsonrpc": "2.0", "id": 1, "method": m, "params": p}).encode(), {"content-type": "application/json", "user-agent": "arkiv-agent-spike/1"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r: x = json.loads(r.read())
    except Exception as e: return "transport"
    return f"ok{len(x['result'])}" if "result" in x else ("gap" if "NotImplemented" in x["error"]["message"] else x["error"]["message"][:40])
blocks = [int(b) for b in sys.argv[1:]]
for ep, url in (("public", BASE), ("keyed", f"{BASE}/{KEY}")):
    for b in blocks:
        h = hex(b); shapes = {
            "noaddr1": [{"fromBlock": h, "toBlock": h}],
            "addr1": [{"address": REG, "fromBlock": h, "toBlock": h}],
            "noaddr10": [{"fromBlock": h, "toBlock": hex(b + 9)}]}
        out = {k: [rpc(url, "eth_getLogs", v) for _ in range(4)] for k, v in shapes.items()}
        print(ep, b, out); time.sleep(0.2)

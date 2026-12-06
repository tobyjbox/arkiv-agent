"""T09 spike: which bulk/historical reads Rabdi serves. Public endpoint by default; key (if used) redacted.

  python3 bulkprobe.py <block_with_entity_tx> [keyed]
Sends one call per method, sequentially (well under any rate limit).
"""
import json, os, sys, urllib.error, urllib.request

BASE = "https://rpc.rabdi.db-chain.testnet.arkiv.network"
KEY = os.environ.get("ARKIV_RABDI_ACCESS_KEY", "")
REG = "0x4400000000000000000000000000000000000044"
URL = f"{BASE}/{KEY}" if len(sys.argv) > 2 and sys.argv[2] == "keyed" and KEY else BASE
red = lambda s: str(s).replace(KEY, "<key>") if KEY else str(s)


def rpc(m, p):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": m, "params": p}).encode()
    req = urllib.request.Request(URL, body, {"content-type": "application/json", "user-agent": "arkiv-agent-spike/1"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        return {"http": e.code, "body": red(e.read()[:200])}
    except Exception as e:
        return {"transport": red(e)}


def short(r):
    if "error" in r: return f"ERROR {r['error'].get('code')}: {red(r['error'].get('message'))[:140]}"
    if "result" not in r: return red(r)[:160]
    v = r["result"]
    if isinstance(v, list): return f"ok list[{len(v)}]"
    if isinstance(v, dict): return f"ok dict keys={sorted(v)[:8]}"
    return f"ok {str(v)[:100]}"


b = int(sys.argv[1]); hb = hex(b)
head = int(rpc("eth_blockNumber", [])["result"], 16)
print("head", head, "probe block", b, "age", head - b)
cases = [
    ("rpc_modules", []),
    ("eth_getBlockReceipts", [hb]),
    ("eth_getLogs addr 1 block", [{"address": REG, "fromBlock": hb, "toBlock": hb}]),
    ("eth_getLogs addr 100 blocks", [{"address": REG, "fromBlock": hb, "toBlock": hex(b + 99)}]),
    ("eth_getLogs no-addr 1 block", [{"fromBlock": hb, "toBlock": hb}]),
    ("eth_getLogs blockHash", None),
    ("debug_getRawReceipts", [hb]),
    ("trace_block", [hb]),
    ("parity_getBlockReceipts", [hb]),
    ("ots_getBlockDetails", [b]),
    ("arkiv_getBlockTiming", []),
    ("arkiv_getEntityCount", []),
    ("eth_newFilter + getFilterLogs", None),
]
for name, params in cases:
    m = name.split()[0]
    if name == "eth_getLogs blockHash":
        h = rpc("eth_getBlockByNumber", [hb, False])["result"]["hash"]
        params = [{"address": REG, "blockHash": h}]
    if m == "eth_newFilter":
        f = rpc("eth_newFilter", [{"address": REG, "fromBlock": hb, "toBlock": hex(b + 99)}])
        print(f"{name:34} newFilter: {short(f)}")
        if "result" in f: print(f"{'':34} getFilterLogs: {short(rpc('eth_getFilterLogs', [f['result']]))}")
        continue
    print(f"{name:34} {short(rpc(m, params))}")

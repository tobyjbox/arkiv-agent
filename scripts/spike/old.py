import sys; sys.path.insert(0, sys.argv[1]); from probe import *
def short(d): return ("ok " + json.dumps(d["result"])[:160]) if ok(d) else "ERR " + str(d["error"])[:160]
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16); print("head", H)
for b in [700007, H - 300]:
    full = rpc("rabdi", "eth_getBlockByNumber", [hex(b), True])
    print(b, "getBlock(full):", short(full)[:80])
    if not ok(full): continue
    txs = full["result"]["transactions"]
    user = [t for t in txs if t.get("to", "").lower() == A]
    print("  txs", len(txs), "to registry", len(user), "types", [t["type"] for t in txs])
    t = (user or txs)[-1]
    print("  input len", len(t["input"]))
    print("  getTransactionByHash:", short(rpc("rabdi", "eth_getTransactionByHash", [t["hash"]]))[:80])
    r = rpc("rabdi", "eth_getTransactionReceipt", [t["hash"]])
    print("  getTransactionReceipt:", short(r)[:80])
    if ok(r) and r["result"]: print("   receipt logs", len(r["result"]["logs"]), "gasUsed", int(r["result"]["gasUsed"], 16), "eff price", int(r["result"]["effectiveGasPrice"], 16), "l1Fee" in r["result"])
    print("  getBlockReceipts:", short(rpc("rabdi", "eth_getBlockReceipts", [hex(b)]))[:80])
print("feeHistory:", short(rpc("rabdi", "eth_feeHistory", ["0x5", "latest", [50]])))

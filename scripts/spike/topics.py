import sys; sys.path.insert(0, sys.argv[1]); from probe import *
sys.path.insert(0, sys.argv[1])
# Event signatures, from SDK ENTITY_EVENTS_ABI (same in 0.8.1 and 1.0.1); read from a recent log sample.
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16)
recent = logs("rabdi", H - 600, H)["result"]
sigs = sorted({l["topics"][0] for l in recent}); print("topic0 seen recently:", len(sigs))
for a, b in [(700000, 700010), (100000, 101000), (700000, 705000), (1200000, 1210000)]:
    d1 = logs("rabdi", a, b); d2 = logs("rabdi", a, b, topics=[sigs])
    r = lambda d: ("ok %d" % len(d["result"])) if ok(d) else "ERR " + d["error"]["message"][:60]
    print(f"[{a},{b}] address only: {r(d1)} | address+topic0 list: {r(d2)}")
# Compare against blockHash per block for a tx-bearing range to check topic-filter completeness.
a = 700000; total_hash = 0
for n in range(a, a + 12):
    blk = rpc("rabdi", "eth_getBlockByNumber", [hex(n), False])["result"]
    if blk["transactions"]: total_hash += len(rpc("rabdi", "eth_getLogs", [{"address": A, "blockHash": blk["hash"]}])["result"])
d2 = logs("rabdi", a, a + 11, topics=[sigs])
print("blocks 700000..700011: logs via blockHash per block", total_hash, "| via topic-filtered range", len(d2["result"]) if ok(d2) else "ERR")

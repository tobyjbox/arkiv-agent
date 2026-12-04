import sys; sys.path.insert(0, sys.argv[1]); from probe import *
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16); print("head", H)
for b in [1505031, 100941, 700007, 1200057, 1505030]:
    blk = rpc("rabdi", "eth_getBlockByNumber", [hex(b), False])["result"]
    d = logs("rabdi", b, b)
    print(b, "txs", len(blk["transactions"]), "single-block logs:", len(d["result"]) if ok(d) else d["error"]["message"])
# Hot window: deepest single-block-with-txs read that works, by stepping back from head.
for back in [200, 500, 800, 1000, 1100, 1200, 1500, 2000]:
    d = logs("rabdi", H - back, H - back + 20)
    print("head-%d +20:" % back, ("ok %d" % len(d["result"])) if ok(d) else "ERR")

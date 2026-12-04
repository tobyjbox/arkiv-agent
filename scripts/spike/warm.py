import sys; sys.path.insert(0, sys.argv[1]); from probe import *
# Does reading a block's receipts first make getLogs on it succeed (cache warm-up)?
for b in [700007, 650123]:
    blk = rpc("rabdi", "eth_getBlockByNumber", [hex(b), False])["result"]
    if len(blk["transactions"]) < 2:
        for x in range(b, b + 300):
            blk = rpc("rabdi", "eth_getBlockByNumber", [hex(x), False], pace=0.3)["result"]
            if len(blk["transactions"]) >= 2: b = x; break
    before = logs("rabdi", b, b)
    for h in blk["transactions"]: rpc("rabdi", "eth_getTransactionReceipt", [h])
    after = [logs("rabdi", b, b) for _ in range(3)]
    r = lambda d: str(len(d["result"])) if ok(d) else "ERR"
    print(b, "txs", len(blk["transactions"]), "before", r(before), "after receipts", [r(d) for d in after])

import sys; sys.path.insert(0, sys.argv[1]); from probe import *
# Per old block: tx count, getLogs by range [n,n], by blockHash, receipts' log count (ground truth).
start = int(sys.argv[2]); n = int(sys.argv[3])
for b in range(start, start + n):
    blk = rpc("rabdi", "eth_getBlockByNumber", [hex(b), False])["result"]
    tx = blk["transactions"]
    rng = logs("rabdi", b, b); bh = rpc("rabdi", "eth_getLogs", [{"address": A, "blockHash": blk["hash"]}])
    truth = sum(len(rpc("rabdi", "eth_getTransactionReceipt", [h])["result"]["logs"]) for h in tx)
    r = lambda d: str(len(d["result"])) if ok(d) else "ERR"
    print(b, "txs", len(tx), "range", r(rng), "blockHash", r(bh), "receipt logs", truth)

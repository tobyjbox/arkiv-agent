import sys; sys.path.insert(0, sys.argv[1]); from probe import *
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16); print("head", H)
# For a few starting points, binary-search the largest span that succeeds.
for start in [H - 3000, 100000, 700000, 1200000]:
    lo, hi = 0, 5000
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if ok(logs("rabdi", start, start + mid)): lo = mid
        else: hi = mid - 1
    d = logs("rabdi", start, start + lo)
    print(f"start {start}: max ok span {lo} -> blocks {start}..{start+lo}, logs={len(d.get('result', []))}")

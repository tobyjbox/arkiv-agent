import sys; sys.path.insert(0, sys.argv[1]); from probe import *
# Deepest `from` for which eth_getLogs [from, head] succeeds (the node's hot window), by binary search.
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16)
lo, hi = 0, 5000  # depth that works / fails
while hi - lo > 10:
    mid = (lo + hi) // 2
    if ok(logs("rabdi", H - mid, H)): lo = mid
    else: hi = mid
print(time.strftime("%H:%M:%S"), "head", H, "hot window depth ~", lo, "blocks (fails at", hi, ")", "boundary block ~", H - lo)

import sys; sys.path.insert(0, sys.argv[1]); from probe import *
# Same old-range getLogs call repeated: does it fail always or only on some backends?
from collections import Counter
for a, b in [(700007, 700007), (700000, 701000), (100000, 105000)]:
    c = Counter()
    for _ in range(10):
        d = logs("rabdi", a, b, pace=1.0)
        c["ok %d" % len(d["result"]) if ok(d) else "ERR"] += 1
    print(f"[{a},{b}] x10:", dict(c))

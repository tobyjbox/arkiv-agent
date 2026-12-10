# Throwaway Sorbet spike probe (T01, mission 2026-12-10-sorbet-spike): paced JSON-RPC, stdlib only.
# Not product code. Usage: python3 scripts/spike/sorbet.py [rpc|query|logs|all]  (prints JSON lines)
import json, sys, time, urllib.request
URL = "https://rpc.sorbet.db-chain.testnet.arkiv.network"
A = "0x4400000000000000000000000000000000000044"
_last = [0.0]

def rpc(method, params, pace=0.25, headers=False):
    wait = _last[0] + pace - time.time()
    if wait > 0: time.sleep(wait)
    _last[0] = time.time()
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(URL, body, {"content-type": "application/json", "user-agent": "spike-probe"})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read(); d = json.loads(raw); h = dict(r.headers)
    except urllib.error.HTTPError as e:
        return {"error": {"http": e.code, "message": e.read()[:200].decode(errors="replace")}}
    d["_ms"] = round((time.time() - t0) * 1000); d["_bytes"] = len(raw)
    if headers: d["_headers"] = {k: v for k, v in h.items() if k.lower().startswith(("ratelimit", "arkiv", "x-rate", "retry"))}
    return d

def short(d, n=300):
    if "error" in d: return {"error": d["error"]}
    s = json.dumps(d.get("result"))
    return {"ok": True, "ms": d.get("_ms"), "bytes": d.get("_bytes"), "result": s[:n] + ("…" if len(s) > n else ""), **({"headers": d["_headers"]} if "_headers" in d else {})}

def out(name, d): print(json.dumps({"probe": name, **(d if isinstance(d, dict) and "probe" not in d else {"value": d})}), flush=True)

def probe_rpc():
    out("chainId", short(rpc("eth_chainId", [], headers=True)))
    out("clientVersion", short(rpc("web3_clientVersion", [])))
    head = int(rpc("eth_blockNumber", [])["result"], 16); out("head", {"value": head})
    out("genesis", short(rpc("eth_getBlockByNumber", ["0x0", False]), 200))
    out("entityCount", short(rpc("arkiv_getEntityCount", [])))
    out("blockTiming", short(rpc("arkiv_getBlockTiming", [])))
    for age in (100, 200_000, head - 10):
        b = rpc("eth_getBlockByNumber", [hex(head - age), True])
        txs = b.get("result", {}).get("transactions", [])
        out(f"block-{age}-back", {"txs": len(txs), "bloomNonZero": b.get("result", {}).get("logsBloom", "0x0").strip("0x") != ""})
        user = [t for t in txs if t["to"] and t["to"].lower() == A and len(t["input"]) > 140]
        if user:
            out(f"tx-{age}-back", short(rpc("eth_getTransactionByHash", [user[0]["hash"]]), 120))
            out(f"receipt-{age}-back", short(rpc("eth_getTransactionReceipt", [user[0]["hash"]]), 400))
            out(f"blockReceipts-{age}-back", short(rpc("eth_getBlockReceipts", [hex(head - age)]), 120))
    out("feeHistory", short(rpc("eth_feeHistory", ["0x4", "latest", []]), 200))
    return head

def q(query, **opts):
    return rpc("arkiv_query", [query, opts], headers=True)

def probe_query(head):
    every = "$expiresAt > u64(0)"
    out("q-basic-limit10", short(q(every, select={"key": True, "createdAt": True, "expiresAt": True, "owner": True}, limit="0xa"), 600))
    for lim in (100, 200, 201, 1000):
        d = q(every, select={"key": True}, limit=hex(lim)); r = d.get("result") or {}
        out(f"q-limit-{lim}", {"error": d["error"]} if "error" in d else {"rows": len(r.get("data", [])), "cursor": bool(r.get("cursor")), "keys": list(r.keys()), "headers": d.get("_headers")})
    d = q(every, select={"key": True}, limit="0x5"); cur = (d.get("result") or {}).get("cursor")
    out("q-cursor-page2", short(q(every, select={"key": True}, limit="0x5", cursor=cur), 200) if cur else {"no_cursor": True})
    out("q-offset", short(q(every + " ORDER BY $key ASC", select={"key": True}, limit="0x5", offset="0x5"), 200))
    out("q-count", short(q(every, select={"count": True}, limit="0x1"), 200))
    out("q-payload-contentType", short(q(every, select={"key": True, "payload": True, "contentType": True}, limit="0x2"), 400))
    out("q-attributes", short(q(every, select={"key": True, "attributes": True, "attributeSchema": True, "creator": True, "updatedAt": True, "creationFlags": True}, limit="0x2"), 900))
    for at in (1000, head - 5000, head - 200_000):
        out(f"q-atBlock-{at}", short(q(every, select={"key": True}, limit="0x2", atBlock=hex(at)), 200))
    out("q-orderby", short(q(every + " ORDER BY $key DESC", select={"key": True}, limit="0x2"), 200))
    out("q-not", short(q("NOT ($expiresAt < u64(1))", select={"key": True}, limit="0x2"), 200))
    out("q-neq", short(q("$expiresAt != u64(1)", select={"key": True}, limit="0x2"), 200))
    out("q-createdAt>0", short(q("$createdAt > u64(0)", select={"key": True, "createdAt": True, "expiresAt": True}, limit="0x64"), 400))
    out("q-createdAt=0", short(q("$createdAt = u64(0)", select={"key": True}, limit="0x2"), 200))
    k = ((q(every, select={"key": True}, limit="0x1").get("result") or {}).get("data") or [{}])[0].get("key")
    if k: out("getEntity", short(rpc("arkiv_getEntity", [k]), 900))

def probe_logs(head):
    for age in (2_000, 20_000, 200_000, 1_000_000, head - 6_000):
        for span in (1_000, 5_000):
            d = rpc("eth_getLogs", [{"address": A, "fromBlock": hex(head - age), "toBlock": hex(head - age + span - 1)}])
            logs = d.get("result") or []
            topics = {}
            for l in logs: topics[l["topics"][0][:10]] = topics.get(l["topics"][0][:10], 0) + 1
            out(f"logs-{age}-back-span{span}", {"error": d["error"]} if "error" in d else {"logs": len(logs), "topics": topics, "ms": d["_ms"]})

def probe_genesis(head):
    """Genesis-seeded entities: no events? page cost and bytes for a snapshot at a pinned block; key-range partitions."""
    g = rpc("eth_getBlockByNumber", ["0x0", True]); out("genesis-txs", {"txs": len((g.get("result") or {}).get("transactions", []))})
    d = rpc("eth_getLogs", [{"address": A, "fromBlock": "0x0", "toBlock": hex(5_999)}])
    out("logs-0-5999", {"error": d["error"]} if "error" in d else {"logs": len(d["result"]), "first_block": int(d["result"][0]["blockNumber"], 16) if d["result"] else None})
    seeded = "$createdAt = u64(0)"
    out("genesis-sample", short(q(seeded, select={"key": True, "owner": True, "createdAt": True, "expiresAt": True, "attributes": True, "contentType": True}, limit="0x3"), 1500))
    pin = head - 10
    for label, select in (("all", {"key": True, "owner": True, "creator": True, "createdAt": True, "updatedAt": True, "expiresAt": True, "creationFlags": True, "attributes": True, "attributeSchema": True, "payload": True, "contentType": True}),
                          ("no-payload", {"key": True, "owner": True, "createdAt": True, "expiresAt": True, "attributes": True, "contentType": True}),
                          ("key-only", {"key": True})):
        cur, ms, size, rows = None, [], [], 0
        for _ in range(5):
            opts = {"select": select, "limit": "0xc8", "atBlock": hex(pin), **({"cursor": cur} if cur else {})}
            d = rpc("arkiv_query", [seeded, opts], pace=0.1)
            if "error" in d: out(f"snapshot-{label}", {"error": d["error"]}); break
            ms.append(d["_ms"]); size.append(d["_bytes"]); rows += len(d["result"]["data"]); cur = d["result"].get("cursor")
            if not cur: break
        else:
            out(f"snapshot-{label}", {"pages": len(ms), "rows": rows, "ms_per_page": ms, "bytes_per_page": size, "bytes_per_row": round(sum(size) / max(rows, 1))})
    # Can a snapshot be split for parallel readers? Key-range and owner predicates.
    out("q-key-range", short(q(seeded + " && $key < 0x1000000000000000000000000000000000000000000000000000000000000000", select={"key": True}, limit="0x2", atBlock=hex(pin)), 300))
    owners = {}
    d = q(seeded, select={"owner": True}, limit="0xc8", atBlock=hex(pin))
    for r in (d.get("result") or {}).get("data", []): owners[r["owner"]] = owners.get(r["owner"], 0) + 1
    out("genesis-owners-in-200", {"owners": len(owners), "top": sorted(owners.values(), reverse=True)[:5]})
    out("q-expires-seeded-min", short(q(seeded + " && $expiresAt < u64(" + str(head + 100_000) + ")", select={"key": True, "expiresAt": True}, limit="0x3", atBlock=hex(pin)), 300))
    for at in (head - 200_000, head - 5_000):
        out(f"q-atBlock-selective-{head - at}-back", short(q("$createdAt > u64(0)", select={"key": True}, limit="0x2", atBlock=hex(at)), 200))

if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    head = probe_rpc() if what in ("rpc", "all") else int(rpc("eth_blockNumber", [])["result"], 16)
    if what in ("query", "all"): probe_query(head)
    if what in ("logs", "all"): probe_logs(head)
    if what in ("genesis", "all"): probe_genesis(head)

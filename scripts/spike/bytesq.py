import sys; sys.path.insert(0, sys.argv[1]); from probe import *
H = int(rpc("rabdi", "eth_blockNumber", [])["result"], 16); cur = None
for page in range(15):
    opt = {"select": {"key": True, "attributeSchema": True, "attributes": True}, "limit": hex(100)}
    if cur: opt["cursor"] = cur
    d = rpc("rabdi", "arkiv_query", [f"$expiresAt > u64({H})", opt]); r = d["result"]
    hit = [e for e in r["data"] if any(a["type"] == "bytes" for a in e.get("attributeSchema", []))]
    if hit:
        e = hit[0]; print("page", page, "schema", e["attributeSchema"]); print("attrs", json.dumps(e["attributes"])[:500])
        print("getEntity", json.dumps(rpc("rabdi", "arkiv_getEntity", [e["key"]])["result"])[:700]); break
    cur = r.get("cursor")
    if not cur: print("no more pages"); break
else: print("no bytes attribute in first 1,500 live entities")

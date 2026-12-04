import sys; sys.path.insert(0, sys.argv[1]); from probe import *
def show(label, d, n=220):
    if ok(d):
        r = d["result"]; s = json.dumps(r)
        extra = f" rows={len(r['data'])} cursor={'cursor' in r} count={r.get('count')}" if isinstance(r, dict) and "data" in r else ""
        print(f"  {label}: ok{extra} {s[:n]}")
    else: print(f"  {label}: ERR {json.dumps(d['error'])[:n]}")
for net in ["rabdi", "tiramisu"]:
    H = int(rpc(net, "eth_blockNumber", [])["result"], 16); print(net, "head", H)
    q = f"$expiresAt > u64({H})"
    sel = {"key": True, "owner": True, "attributes": True, "expiresAt": True}
    show("query old shape limit 200 + atBlock", rpc(net, "arkiv_query", [q, {"select": sel, "limit": hex(200), "atBlock": hex(H - 5)}]), 120)
    old = rpc(net, "arkiv_query", [q, {"select": {"key": True}, "limit": hex(50)}])
    show("query old shape limit 50", old, 80)
    if ok(old) and old["result"].get("cursor"):
        show("  next page by cursor", rpc(net, "arkiv_query", [q, {"select": {"key": True}, "limit": hex(50), "cursor": old["result"]["cursor"]}]), 80)
    show("query new shape limit 100 offset 100 count", rpc(net, "arkiv_query", [q, {"select": {"key": True, "count": True}, "limit": hex(100), "offset": hex(100)}]), 80)
    show("query limit 101", rpc(net, "arkiv_query", [q, {"select": {"key": True}, "limit": hex(101)}]), 120)
    show("query ORDER BY", rpc(net, "arkiv_query", [q + " ORDER BY $expiresAt DESC", {"select": {"key": True, "expiresAt": True}, "limit": hex(3)}]), 160)
    show("query != and EXISTS", rpc(net, "arkiv_query", [f"$owner != addr(0x0000000000000000000000000000000000000000)", {"select": {"key": True}, "limit": hex(2)}]), 120)
    key = old["result"]["data"][0]["key"] if ok(old) and old["result"]["data"] else None
    if key: show("getEntity", rpc(net, "arkiv_getEntity", [key]), 200)
    show("getBlockTiming", rpc(net, "arkiv_getBlockTiming", []), 200)
    show("getEntityCount", rpc(net, "arkiv_getEntityCount", []), 120)
    show("query new shape limit 100 (no offset/count)", rpc(net, "arkiv_query", [q, {"select": {"key": True}, "limit": hex(100)}]), 80)
    show("query offset only", rpc(net, "arkiv_query", [q, {"select": {"key": True}, "limit": hex(10), "offset": hex(10)}]), 80)
    show("query count only", rpc(net, "arkiv_query", [q, {"select": {"key": True, "count": True}, "limit": hex(10)}]), 80)
    show("query atBlock 2000 back", rpc(net, "arkiv_query", [q.replace(str(H), str(H - 2000)), {"select": {"key": True}, "limit": hex(10), "atBlock": hex(H - 2000)}]), 120)
    show("query select createdAt/creator", rpc(net, "arkiv_query", [q, {"select": {"key": True, "createdAt": True, "creator": True, "updatedAt": True}, "limit": hex(1)}]), 220)

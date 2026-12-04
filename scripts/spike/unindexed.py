import sys; sys.path.insert(0, sys.argv[1]); from probe import *
K = "0xf36b5b72fbde08a591f9025faa2c278f647514d9be1e563f65e9e3843e59a0c9"
e = rpc("rabdi", "arkiv_getEntity", [K])["result"]; a = {x["name"]: x for x in e["attributes"]}
sch = rpc("rabdi", "arkiv_query", [f"$key = key({K})", {"select": {"attributeSchema": True}}])["result"]["data"][0]["attributeSchema"]
idx = {s["name"]: s["indexed"] for s in sch}
for name in ["category", "status", "priority", "title", "language", "size"]:
    v = a[name]; lit = ("str('" + v['value'].replace("'", "''") + "')") if v["type"] == "str" else f"{v['type']}({int(v['value'], 16)})"
    d = rpc("rabdi", "arkiv_query", [f"{name} = {lit} AND $key = key({K})", {"select": {"key": True}}])
    print(f"{name} (indexed={idx[name]}): ", (f"ok rows={len(d['result']['data'])}") if ok(d) else "ERR " + d["error"]["message"][:100])

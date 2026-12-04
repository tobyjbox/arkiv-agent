// Throwaway spike: do SDK 0.8.1-rendered expressions (every operator Ask compiles to) run on Rabdi and Tiramisu?
import { addr, bool, dec, i32, key, str, u256, u64 } from "@arkiv-network/sdk/attr";
import { and, eq, gt, gte, lt, lte, not, or, render, startsWith } from "@arkiv-network/sdk/query";
const urls = { rabdi: "https://rpc.rabdi.db-chain.testnet.arkiv.network", tiramisu: "https://rpc.tiramisu.db-chain.testnet.arkiv.network" };
const exprs = {
  "eq str": eq("status", str("open")), "and eq+gte u64": and([eq("type", str("x")), gte("priority", u64(1))]),
  "or": or([eq("a", str("1")), eq("b", str("2"))]), "not eq": not(eq("status", str("done"))),
  "startsWith": startsWith("title", "Ar"), "lt/lte i32": and([lt("version", i32(5)), lte("version", i32(4))]),
  "eq bool": eq("flag", bool(true)), "eq dec": eq("price", dec("1.5")), "eq u256": eq("n", u256(7n)),
  "eq addr $owner": eq("$owner", addr("0x61b26f78d55939497a51fc11281878fc6fb77209")), "eq key $key": eq("$key", key(`0x${"11".repeat(32)}`)),
  "gt $expiresAt": gt("$expiresAt", u64(1n)),
};
for (const [net, url] of Object.entries(urls)) {
  const out: string[] = [];
  for (const [label, e] of Object.entries(exprs)) {
    await new Promise((r) => setTimeout(r, 600));
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "arkiv_query", params: [render(e), { select: { key: true }, limit: "0x1" }] }) }).then((r) => r.json());
    out.push(res.error ? `${label}: ERR ${res.error.message.slice(0, 70)} [${render(e)}]` : `${label}: ok`);
  }
  console.log(net + "\n  " + out.join("\n  "));
}

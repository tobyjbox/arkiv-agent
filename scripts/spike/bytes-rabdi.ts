// Throwaway spike: find a recent Rabdi create carrying a `bytes` attribute and see how the node
// returns it via arkiv_getEntity and arkiv_query. Not product code.
const hexToString = (h: string, _o?: unknown) => Buffer.from(h.slice(2), "hex").toString("utf8");
import { createArkivClient } from "../../packages/core/src/client.ts";
import { readEvents } from "../../packages/indexer/src/chain.ts";
import { decodeOps } from "../../packages/indexer/src/calldata.ts";
const client = createArkivClient("https://rpc.rabdi.db-chain.testnet.arkiv.network", undefined, { retryCount: 1 });
const head = await client.getBlockNumber();
const events = (await readEvents(client, head - 600n, head)).filter((e) => e.kind === "created");
for (const e of events.slice(-80).reverse()) {
  const op = decodeOps((await client.getTransaction({ hash: e.tx })).input)[e.op];
  if (op?.kind !== "create") continue;
  const b = op.attributes.find((a) => (a.typeId & 0x7f) === 7);
  if (!b) continue;
  console.log("bytes attr name:", hexToString(b.name, { size: 32 }).replace(/\0+$/, ""), "len", (b.value.length - 2) / 2, "names:", op.attributes.map((a) => hexToString(a.name, { size: 32 }).replace(/\0+$/, "") + ":" + a.typeId).join(","));
  const ent = await client.request({ method: "arkiv_getEntity" as never, params: [e.key] as never });
  if (ent === null) { console.log("  (gone)"); continue; }
  console.log("getEntity:", JSON.stringify(ent).slice(0, 900));
  const q = await client.request({ method: "arkiv_query" as never, params: [`$key = key(${e.key})`, { select: { key: true, attributes: true } }] as never });
  console.log("query attributes:", JSON.stringify(q).slice(0, 400));
  break;
}

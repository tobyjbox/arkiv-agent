// Throwaway spike: tally attribute names (and which bytes-typed names) across recent Rabdi creates.
import { createArkivClient } from "../../packages/core/src/client.ts";
import { readEvents } from "../../packages/indexer/src/chain.ts";
import { decodeOps } from "../../packages/indexer/src/calldata.ts";
const name = (h: string) => Buffer.from(h.slice(2), "hex").toString("utf8").replace(/\0+$/, "");
const client = createArkivClient("https://rpc.rabdi.db-chain.testnet.arkiv.network", undefined, { retryCount: 1 });
const head = await client.getBlockNumber();
const ev = (await readEvents(client, head - 300n, head)).filter((e) => e.kind === "created");
const txs = [...new Set(ev.map((e) => e.tx))].slice(-40);
const tally: Record<string, number> = {}; const owners = new Set<string>();
for (const tx of txs) {
  await new Promise((r) => setTimeout(r, 150));
  const t = await client.getTransaction({ hash: tx }); owners.add(t.from);
  for (const op of decodeOps(t.input)) if (op.kind === "create") for (const a of op.attributes) { const k = `${name(a.name)}:${a.typeId & 0x7f}`; tally[k] = (tally[k] ?? 0) + 1; }
}
console.log("creates", ev.length, "txs sampled", txs.length, "senders", owners.size);
console.log(Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${k}=${v}`).join(" "));
console.log("any $-names:", Object.keys(tally).filter((k) => k.startsWith("$")));

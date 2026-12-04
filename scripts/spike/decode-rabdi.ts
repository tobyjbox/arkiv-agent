// Throwaway spike: run our own indexer read path (readEvents + decodeOps + applyWire) against the
// last ~N Rabdi blocks on the public endpoint, and report what decodes. Not product code.
import { createArkivClient } from "../../packages/core/src/client.ts";
import { readEvents } from "../../packages/indexer/src/chain.ts";
import { decodeOps } from "../../packages/indexer/src/calldata.ts";
import { TYPE_TAGS } from "../../packages/indexer/src/abi.ts";

const net = process.argv[2] ?? "rabdi";
const url = net === "rabdi" ? "https://rpc.rabdi.db-chain.testnet.arkiv.network" : "https://rpc.tiramisu.db-chain.testnet.arkiv.network";
const span = BigInt(process.argv[3] ?? 600);
const client = createArkivClient(url, undefined, { retryCount: 1 });
const head = await client.getBlockNumber();
const events = await readEvents(client, head - span, head);
const kinds: Record<string, number> = {};
for (const e of events) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
console.log(net, "head", head, "span", span, "events", events.length, kinds, "owners", new Set(events.map((e) => e.owner)).size);

const typeIds: Record<string, number> = {};
let txs = 0, opsMatch = 0, opsMismatch = 0;
for (const tx of [...new Set(events.filter((e) => e.kind === "created" || e.kind === "patched").map((e) => e.tx))].slice(0, 12)) {
  await new Promise((r) => setTimeout(r, 400));
  const t = await client.getTransaction({ hash: tx });
  const ops = decodeOps(t.input);
  const logs = events.filter((e) => e.tx === tx);
  txs++;
  for (const e of logs) {
    const op = ops[e.op];
    if (e.kind !== "created" && e.kind !== "patched") continue;
    const ok = (e.kind === "created" && op?.kind === "create") || (e.kind === "patched" && op?.kind === "patch");
    ok ? opsMatch++ : opsMismatch++;
    const attrs = op?.kind === "create" ? op.attributes : op?.kind === "patch" ? op.mutations : [];
    for (const a of attrs) {
      const low = a.typeId & 0x7f, flag = a.typeId & 0x80 ? "+indexed" : "";
      const k = `${a.typeId}(${TYPE_TAGS[low as keyof typeof TYPE_TAGS] ?? "?"}${flag})`;
      typeIds[k] = (typeIds[k] ?? 0) + 1;
    }
  }
}
console.log("txs decoded", txs, "event<->op match", opsMatch, "mismatch", opsMismatch);
console.log("wire typeIds seen", typeIds, "known to TYPE_TAGS as-is:", Object.keys(typeIds).filter((k) => Number(k.split("(")[0]) in TYPE_TAGS));

// Throwaway spike (T01, sorbet-spike): our own readEvents + decodeOps + applyWire on Sorbet, checked
// against the node's arkiv_getEntity for creates still live. Which attribute format (tiramisu | rabdi) fits?
// Run from packages/indexer (module resolution): copy in, pnpm exec tsx <copy> [blocks back=800] [older-from]
import { createPublicClient, defineChain, type Hex, hexToString, http } from "viem";
import { type AttrFormat } from "./src/abi.ts";
import { applyWire, emptyState, valueText } from "./src/attributes.ts";
import { decodeOps } from "./src/calldata.ts";
import { readEvents } from "./src/chain.ts";

const sorbet = defineChain({ id: 7706815, name: "Sorbet", nativeCurrency: { name: "GLM", symbol: "GLM", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.sorbet.db-chain.testnet.arkiv.network"] } } });
const client = createPublicClient({ chain: sorbet, transport: http(undefined, { retryCount: 2 }) });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type NodeAttr = { name: string; type: string; value: string };
type NodeEntity = { attributes?: NodeAttr[]; payload?: Hex; contentType?: string };

async function decodeRange(from: bigint, to: bigint, compare = true) {
  const events = await readEvents(client as never, from, to);
  const kinds: Record<string, number> = {};
  for (const e of events) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
  const typeIds: Record<number, number> = {};
  const names: Record<string, number> = {};
  const match: Record<AttrFormat, number> = { tiramisu: 0, rabdi: 0 };
  let decoded = 0, failed = 0, compared = 0, gone = 0;
  const firstMismatch: Record<string, unknown> = {};
  const txs = [...new Set(events.filter((e) => e.kind === "created" || e.kind === "patched").map((e) => e.tx))].slice(0, 60);
  for (const hash of txs) {
    await sleep(100);
    const tx = await client.getTransaction({ hash });
    let ops;
    try { ops = decodeOps(tx.input); decoded++; } catch { failed++; continue; }
    const created = events.filter((e) => e.tx === hash && e.kind === "created");
    for (const [i, op] of ops.entries()) {
      if (op.kind !== "create") continue;
      for (const a of op.attributes) { typeIds[a.typeId] = (typeIds[a.typeId] ?? 0) + 1; names[hexToString(a.name, { size: 32 }).replace(/\0+$/, "")] = 1; }
      const ev = created.find((e) => e.op === i) ?? created[i];
      if (!compare || !ev) continue;
      const node = (await client.request({ method: "arkiv_getEntity" as never, params: [ev.key] as never }).catch(() => null)) as NodeEntity | null;
      if (!node) { gone++; continue; }
      compared++;
      for (const format of ["tiramisu", "rabdi"] as AttrFormat[]) {
        const s = applyWire(emptyState(), op.attributes, format);
        const ours = [...s.attrs].map(([n, a]) => `${n}=${a.type}:${a.value}`).sort();
        const theirs = (node.attributes ?? []).filter((a) => a.type !== "bytes").map((a) => `${a.name}=${a.type}:${a.type === "str" ? a.value : valueText(a.type as never, a.value as Hex)}`).sort();
        const payloadOk = (s.payload ? Buffer.from(s.payload).toString("hex") : "") === (node.payload ?? "0x").slice(2);
        const ctOk = format === "rabdi" || (s.contentType ?? null) === (node.contentType ?? null);
        if (JSON.stringify(ours) === JSON.stringify(theirs) && payloadOk && ctOk) match[format]++;
        else firstMismatch[format] ??= { ours: ours.slice(0, 4), theirs: theirs.slice(0, 4), payloadOk, ctOk };
      }
    }
  }
  return { from: String(from), to: String(to), events: events.length, kinds, txsDecoded: decoded, decodeFailed: failed, typeIds, attrNames: Object.keys(names).slice(0, 12), compared, gone, match, firstMismatch };
}

const head = await client.getBlockNumber();
const back = BigInt(process.argv[2] ?? 800);
console.log(JSON.stringify(await decodeRange(head - back, head)));
if (process.argv[3]) { const f = BigInt(process.argv[3]); console.log(JSON.stringify(await decodeRange(f, f + 2_999n, false))); }

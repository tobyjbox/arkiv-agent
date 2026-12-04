// Run from a scratch folder with `npm i @arkiv-network/sdk@1.0.1 viem@2.57.13` (not a repo dependency).
// Spike: SDK 1.0.1 against Tiramisu (local defineChain) and Rabdi (public endpoint).
import { createPublicClient } from "@arkiv-network/sdk";
import { rabdi } from "@arkiv-network/sdk/chains";
import { runQuery } from "@arkiv-network/sdk/query";
import { defineChain, http } from "viem";
const tiramisu = defineChain({ id: 7738577, name: "Tiramisu", nativeCurrency: { name: "GLM", symbol: "GLM", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.tiramisu.db-chain.testnet.arkiv.network"] } } });
const nets = { tiramisu, rabdi: rabdi({ accessKey: "" }) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t = async (label, f) => { await sleep(700); try { const r = await f(); console.log("  ok  ", label, r); } catch (e) { console.log("  FAIL", label, (e.shortMessage ?? e.message).split("\n")[0].slice(0, 140)); } };
for (const [name, chain] of Object.entries(nets)) {
  console.log(name);
  const c = createPublicClient({ chain, transport: http(undefined, { retryCount: 0 }) });
  const head = await c.getBlockNumber();
  const q = `$expiresAt > u64(${head})`;
  await t("runQuery page 1 (limit 100, attributes)", async () => { const r = await runQuery(c, { query: q, select: { key: true, owner: true, createdAt: true, expiresAt: true, attributes: true }, limit: 100 }); return `${r.entities.length} entities, first attrs ${Object.keys(r.entities[0]?.attributes ?? {}).length}`; });
  await t("runQuery page 2 (offset 100)", async () => (await runQuery(c, { query: q, select: { key: true }, limit: 100, offset: 100 })).entities.length);
  await t("runQuery count", async () => String((await runQuery(c, { query: q, select: { key: true }, limit: 1, count: true })).count));
  await t("runQuery ORDER BY", async () => (await runQuery(c, { query: q + " ORDER BY $createdAt DESC", select: { key: true }, limit: 5 })).entities.length);
  await t("getEntity", async () => { const k = (await runQuery(c, { query: q, select: { key: true }, limit: 1 })).entities[0].key; await sleep(500); const e = await c.getEntity(k); return `owner ${e.owner?.slice(0, 10)} attrs ${Object.keys(e.$attributes ?? e.attributes ?? {}).length}`; });
  await t("getBlockTiming", async () => JSON.stringify(await c.getBlockTiming(), (_, v) => (typeof v === "bigint" ? String(v) : v)));
}

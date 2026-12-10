// Throwaway spike (T01, sorbet-spike): SDK 0.8.1 (our pin) and 1.0.1 (the sdk-v1 alias) against Sorbet.
// Run from packages/core: pnpm exec tsx ../../scripts/spike/sorbet-sdk.ts
import { createPublicClient as create081 } from "@arkiv-network/sdk";
import { u64 } from "@arkiv-network/sdk/attr";
import { eq, gt } from "@arkiv-network/sdk/query";
import { createPublicClient as create101 } from "@arkiv-network/sdk-v1";
import { runQuery } from "@arkiv-network/sdk-v1/query";
import { defineChain, http } from "viem";

const sorbet = defineChain({ id: 7706815, name: "Sorbet", nativeCurrency: { name: "GLM", symbol: "GLM", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.sorbet.db-chain.testnet.arkiv.network"] } } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const show = (v: unknown) => JSON.stringify(v, (_, x) => (typeof x === "bigint" ? String(x) : x instanceof Uint8Array ? `<${x.length} bytes>` : x)).slice(0, 220);
const t = async (label: string, f: () => Promise<unknown>) => {
  await sleep(250);
  try { console.log("  ok  ", label, show(await f())); } catch (e) { const x = e as { shortMessage?: string; message: string; details?: string }; console.log("  FAIL", label, (x.details ?? x.shortMessage ?? x.message).split("\n")[0]!.slice(0, 160)); }
};

const c8 = create081({ chain: sorbet, transport: http(undefined, { retryCount: 0 }) });
const head = await c8.getBlockNumber();
const where = gt("$expiresAt", u64(head));
console.log("SDK 0.8.1");
await t("select key/owner/attributes/payload/contentType limit 200", async () => { const r = await c8.select({ key: true, owner: true, createdAt: true, expiresAt: true, attributes: true, payload: true, contentType: true }).where(where).limit(200).fetch(); return { rows: r.entities.length, first: r.entities[0] }; });
await t("next page via cursor", async () => { const r = await c8.select({ key: true }).where(where).limit(5).fetch(); const n = await (r as unknown as { next: () => Promise<{ entities: unknown[] }> }).next(); return n.entities.length; });
await t("atBlock head-1000", async () => (await c8.select({ key: true }).where(gt("$expiresAt", u64(head - 1000n))).limit(5).atBlock(head - 1000n).fetch()).entities.length);
await t("getEntity", async () => { const k = (await c8.select({ key: true }).where(where).limit(1).fetch()).entities[0]!.key; return c8.getEntity(k); });
await t("two predicates (builder joins with &&)", async () => (await c8.select({ key: true }).where([gt("$expiresAt", u64(head)), eq("project", "arkiv-chain-indexer-baseload")]).limit(2).fetch()).entities.length);
await t("raw query with AND via buildQuery", async () => (await (c8 as unknown as { query: (q: string, o?: unknown) => Promise<{ entities: unknown[] }> }).query(`$expiresAt > u64(${head}) AND project = "arkiv-chain-indexer-baseload"`)).entities.length);
await t("getEntityCount", async () => (c8 as unknown as { getEntityCount: () => Promise<bigint> }).getEntityCount());

const c1 = create101({ chain: sorbet, transport: http(undefined, { retryCount: 0 }) });
const q = `$expiresAt > u64(${head})`;
console.log("SDK 1.0.1");
await t("runQuery limit 100 attributes", async () => { const r = await runQuery(c1, { query: q, select: { key: true, owner: true, createdAt: true, expiresAt: true, attributes: true }, limit: 100 }); return { rows: r.entities.length, first: r.entities[0] }; });
await t("runQuery offset 100", async () => (await runQuery(c1, { query: q, select: { key: true }, limit: 100, offset: 100 })).entities.length);
await t("runQuery count", async () => (await runQuery(c1, { query: q, select: { key: true }, limit: 1, count: true })).count);
await t("runQuery ORDER BY", async () => (await runQuery(c1, { query: q + " ORDER BY $key ASC", select: { key: true }, limit: 5 })).entities.length);
await t("getEntity", async () => { const k = (await runQuery(c1, { query: q, select: { key: true }, limit: 1 })).entities[0]!.key; return c1.getEntity(k); });
await t("getBlockTiming", async () => c1.getBlockTiming());

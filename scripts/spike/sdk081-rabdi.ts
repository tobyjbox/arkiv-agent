// Throwaway spike: our pinned SDK 0.8.1 (query builder, as Ask uses it) against Rabdi via a local chain.
import { createPublicClient } from "@arkiv-network/sdk";
import { u64 } from "@arkiv-network/sdk/attr";
import { gt } from "@arkiv-network/sdk/query";
import { defineChain, http } from "viem";
const rabdi = defineChain({ id: 7794095, name: "Rabdi", nativeCurrency: { name: "Golem", symbol: "tGLM", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.rabdi.db-chain.testnet.arkiv.network"] } } });
const c = createPublicClient({ chain: rabdi, transport: http(undefined, { retryCount: 0 }) });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const t = async (label: string, f: () => Promise<unknown>) => { await sleep(700); try { console.log("  ok  ", label, await f()); } catch (e) { const x = e as { shortMessage?: string; message: string }; console.log("  FAIL", label, (x.shortMessage ?? x.message).split("\n")[0].slice(0, 150)); } };
const head = await c.getBlockNumber();
const where = gt("$expiresAt", u64(head));
const base = { key: true, owner: true, createdAt: true, expiresAt: true, attributes: true } as const;
await t("select (Ask's fields minus payload) limit 100 at head", async () => { const r = await c.select(base).where(where).limit(100).atBlock(head).fetch(); return `${r.entities.length} rows, cursor ${Boolean((r as { cursor?: string }).cursor)}`; });
await t("next page via cursor", async () => { const r = await c.select({ key: true }).where(where).limit(100).atBlock(head).fetch(); await sleep(500); const n = await (r as unknown as { next: () => Promise<{ entities: unknown[] }> }).next(); return n.entities.length; });
await t("select with payload + contentType (Ask today)", async () => (await c.select({ ...base, payload: true, contentType: true }).where(where).limit(100).fetch()).entities.length);
await t("limit 200 (PAGE_SIZE today)", async () => (await c.select({ key: true }).where(where).limit(200).fetch()).entities.length);
await t("atBlock 1,000 back", async () => (await c.select({ key: true }).where(gt("$expiresAt", u64(head - 1000n))).limit(10).atBlock(head - 1000n).fetch()).entities.length);
await t("getEntityCount", async () => String(await (c as unknown as { getEntityCount: () => Promise<bigint> }).getEntityCount()));

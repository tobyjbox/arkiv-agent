import { createPublicClient } from "@arkiv-network/sdk";
import { tiramisu } from "@arkiv-network/sdk/chains";
import { render } from "@arkiv-network/sdk/query";
import { http } from "viem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allLive, createArkivClient, createSdk08Client } from "./client.ts";
import { attempt } from "./result.ts";

describe("allLive", () => {
  it("renders a predicate on the indexed expiry attribute", () => {
    expect(render(allLive(1_178_998n))).toBe("$expiresAt > u64(1178998)");
  });
});

describe("attempt", () => {
  it("folds a throw into an rpc error", async () => {
    const result = await attempt(() => Promise.reject(new Error("boom")));
    expect(result).toMatchObject({ ok: false, error: { kind: "rpc", message: "boom" } });
  });
});

type Sent = { url: string; headers: Record<string, string>; body: unknown };

/** Captures every request a client sends; answers `result`, or a JSON-RPC error when `fail` is set. */
function captureFetch(fail = false) {
  const sent: Sent[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    sent.push({ url: new URL(String(input instanceof Request ? input.url : input)).href, headers: Object.fromEntries(new Headers(init?.headers).entries()), body });
    const reply = fail ? { jsonrpc: "2.0", id: body.id, error: { code: -32603, message: "boom" } } : { jsonrpc: "2.0", id: body.id, result: "0x10" };
    return new Response(JSON.stringify(reply), { headers: { "content-type": "application/json" } });
  });
  return sent;
}

const TIRAMISU_KEY = "tiramisu-secret-1234";
const RABDI_KEY = "rabdi-secret-5678";
const env = { ARKIV_API_KEY: TIRAMISU_KEY, ARKIV_RABDI_ACCESS_KEY: RABDI_KEY };

describe("createArkivClient", () => {
  beforeEach(() => vi.stubEnv("ARKIV_API_KEY", TIRAMISU_KEY));
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("sends Tiramisu requests exactly as the pre-network client did", async () => {
    // The client on main before networks: SDK 0.8.1, `tiramisu` chain, key in X-API-KEY.
    const before = createPublicClient({ chain: tiramisu, transport: http(tiramisu.rpcUrls.default.http[0], { retryCount: 5, retryDelay: 400, timeout: 30_000, maxResponseBodySize: 32 * 1024 * 1024, fetchOptions: { headers: { "X-API-KEY": TIRAMISU_KEY } } }) });
    const after = createArkivClient("tiramisu", { env });
    const sent = captureFetch();
    await before.getBlockNumber({ cacheTime: 0 });
    await after.getBlockNumber({ cacheTime: 0 });
    const [a, b] = sent;
    expect(b?.url).toBe(a?.url);
    expect(b?.headers).toEqual(a?.headers);
    expect({ ...(b?.body as object), id: 0 }).toEqual({ ...(a?.body as object), id: 0 });
    expect(after.chain).toBe(before.chain);
  });

  it("keeps the ARKIV_RPC_URL override for Tiramisu only", async () => {
    const sent = captureFetch();
    await createArkivClient("tiramisu", { env: { ARKIV_RPC_URL: "https://tiramisu.proxy.test" } }).getBlockNumber({ cacheTime: 0 });
    await createArkivClient("rabdi", { env: { ARKIV_RPC_URL: "https://tiramisu.proxy.test" } }).getBlockNumber({ cacheTime: 0 });
    expect(sent.map((s) => s.url)).toEqual(["https://tiramisu.proxy.test/", "https://rpc.rabdi.db-chain.testnet.arkiv.network/"]);
  });

  it("sends the Rabdi key in the URL path, not in a header, on the Rabdi chain", async () => {
    const client = createArkivClient("rabdi", { env });
    const sent = captureFetch();
    await client.getBlockNumber({ cacheTime: 0 });
    expect(sent[0]?.url).toBe(`https://rpc.rabdi.db-chain.testnet.arkiv.network/${RABDI_KEY}`);
    expect(Object.keys(sent[0]?.headers ?? {})).not.toContain("x-api-key");
    expect(client.chain.id).toBe(7_794_095);
    expect(JSON.stringify(client.chain)).not.toContain(RABDI_KEY);
  });

  it("reads Sorbet on SDK 0.8.1 with its own chain, endpoint and header key, never Tiramisu's", async () => {
    const sent = captureFetch();
    const client = createArkivClient("sorbet", { env: { ...env, ARKIV_SORBET_ACCESS_KEY: "sorbet-secret-9012" } });
    await client.getBlockNumber({ cacheTime: 0 });
    expect(sent[0]?.url).toBe("https://rpc.sorbet.db-chain.testnet.arkiv.network/");
    expect(sent[0]?.headers["x-api-key"]).toBe("sorbet-secret-9012");
    expect(client.chain.id).toBe(7_706_815);
    expect(client.chain.name).toBe("Sorbet");
    await createArkivClient("sorbet", { env }).getBlockNumber({ cacheTime: 0 });
    expect(sent[1]?.headers["x-api-key"]).toBeUndefined(); // Tiramisu's key never goes to Sorbet
  });

  it("gives an SDK 0.8 client only for an SDK 0.8 network", () => {
    expect(createSdk08Client("sorbet", { env }).chain.id).toBe(7_706_815);
    expect(createSdk08Client("tiramisu", { env }).chain).toBe(tiramisu);
    expect(() => createSdk08Client("rabdi", { env })).toThrow(/Rabdi speaks SDK 1.0/);
  });

  it("never puts the Rabdi key in an error message", async () => {
    const client = createArkivClient("rabdi", { env, retryCount: 0 });
    captureFetch(true);
    const error = await client.getBlockNumber({ cacheTime: 0 }).then(() => null, (e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toContain("rpc.rabdi.db-chain.testnet.arkiv.network");
    expect(error?.message).not.toContain(RABDI_KEY);
    const folded = await attempt(() => Promise.reject(new Error(`GET https://rpc.rabdi.db-chain.testnet.arkiv.network/${RABDI_KEY} failed`)));
    vi.stubEnv("ARKIV_RABDI_ACCESS_KEY", RABDI_KEY);
    const redacted = await attempt(() => Promise.reject(new Error(`GET https://rpc.rabdi.db-chain.testnet.arkiv.network/${RABDI_KEY} failed`)));
    expect(folded.ok || folded.error.message).toContain(RABDI_KEY); // env had no key yet: nothing to redact
    expect(redacted.ok || redacted.error.message).toBe("GET https://rpc.rabdi.db-chain.testnet.arkiv.network/<key> failed");
  });

  it("uses the public Rabdi endpoint when no key is set", async () => {
    const sent = captureFetch();
    await createArkivClient("rabdi", { env: {} }).getBlockNumber({ cacheTime: 0 });
    expect(sent[0]?.url).toBe("https://rpc.rabdi.db-chain.testnet.arkiv.network/");
  });
});

import type { AnyArkivClient } from "@arkiv-agent/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { retryAfterSeconds } from "./run.ts";
import { runAskRabdi } from "./run-rabdi.ts";

const KEY = "test-key-not-real-1234";

/** A client whose response throws while it is read: the error escapes queryPage's own handling. */
const throwingClient = (message: string) => () => ({
  request: async () => ({ get data(): never { throw new Error(message); } }),
}) as unknown as AnyArkivClient;

describe("runAskRabdi error path (T07 I1)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("redacts the access key from a thrown error, raw and URL-encoded", async () => {
    vi.stubEnv("ARKIV_RABDI_ACCESS_KEY", KEY);
    const r = await runAskRabdi(throwingClient(`GET https://rpc/${KEY} and ${encodeURIComponent(`${KEY}/x`)} failed\nbody`), 'type = "x"');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.kind).toBe("rpc");
    expect(r.error.message).toBe("GET https://rpc/<key> and <key>%2Fx failed");
    expect(r.error.message).not.toContain(KEY);
  });
});

type OnResponse = (response: Response) => void;
/** A fake Rabdi client: `answer` sees the request params and the transport's onResponse hook. */
const fakeClient = (answer: (params: readonly unknown[], onResponse: OnResponse) => Promise<unknown>) =>
  (_signal: AbortSignal, onResponse: OnResponse) => ({ request: ({ params }: { params: readonly unknown[] }) => answer(params, onResponse) }) as unknown as AnyArkivClient;
const sentLimit = (params: readonly unknown[]) => Number.parseInt((params[1] as { limit: string }).limit, 16);

describe("runAskRabdi pages (T21 Q7, design/08 check 17)", () => {
  it("asks for Rabdi's 100-row page when the plan has its default limit, and fewer when it asks for fewer", async () => {
    const limits: number[] = [];
    const client = fakeClient(async (params) => { limits.push(sentLimit(params)); return { data: [], blockNumber: "0x10" }; });
    await runAskRabdi(client, 'type = "x"', { limit: 50 });
    await runAskRabdi(client, 'type = "x"');
    await runAskRabdi(client, 'type = "x"', { limit: 10 });
    expect(limits).toEqual([100, 100, 10]);
  });
});

describe("runAskRabdi rate limit (T21 Q8, design/08 check 20)", () => {
  const limited = (headers: Record<string, string>) => fakeClient(async (_p, onResponse) => {
    onResponse(new Response("", { status: 429, headers }));
    throw new Error("HTTP request failed. Status: 429");
  });

  it("takes the wait from Retry-After, and says public only without a key", async () => {
    const r = await runAskRabdi(limited({ "retry-after": "7" }), 'type = "x"', { isKeyed: false });
    expect(r.ok ? null : r.error).toEqual({ kind: "rate-limited", message: "Rabdi's public endpoint is rate limiting requests.", retryAfterS: 7 });
    const keyed = await runAskRabdi(limited({ "retry-after": "7" }), 'type = "x"', { isKeyed: true });
    expect(keyed.ok ? "" : keyed.error.message).not.toMatch(/public/);
  });

  it("answers on the first 429, without waiting for the transport's own retry", async () => {
    const slow = fakeClient((_p, onResponse) => { onResponse(new Response("", { status: 429, headers: { "retry-after": "7" } })); return new Promise(() => {}); });
    const started = Date.now();
    const r = await runAskRabdi(slow, 'type = "x"', { timeoutMs: 5_000 });
    expect(r.ok ? null : r.error.kind).toBe("rate-limited");
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  it("waits 20 s when the node gives no Retry-After, and reads an HTTP-date one", async () => {
    const r = await runAskRabdi(limited({}), 'type = "x"');
    expect(r.ok ? null : r.error.retryAfterS).toBe(20);
    expect(retryAfterSeconds(new Date(Date.parse("2026-12-05T12:00:30Z")).toUTCString(), Date.parse("2026-12-05T12:00:00Z"))).toBe(30);
    expect(retryAfterSeconds("soon")).toBeNull();
  });
});

describe("runAskRabdi unreachable (T21 Q9, design/08 check 21)", () => {
  it("says Rabdi can't be reached when nothing answered, not 'fetch failed'", async () => {
    const r = await runAskRabdi(fakeClient(async () => { throw new TypeError("fetch failed"); }), 'type = "x"');
    expect(r.ok ? null : r.error).toEqual({ kind: "unreachable", message: "Can't reach Rabdi's node right now." });
  });

  it("keeps a node's own error as an rpc error once it has answered", async () => {
    const r = await runAskRabdi(fakeClient(async (_p, onResponse) => { onResponse(new Response("", { status: 500 })); throw new Error("fetch failed"); }), 'type = "x"');
    expect(r.ok ? null : r.error.kind).toBe("rpc");
  });
});

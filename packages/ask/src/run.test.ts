import type { ArkivClient } from "@arkiv-agent/core";
import { eq } from "@arkiv-network/sdk/query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runAsk } from "./run.ts";

const KEY = "test-key-not-real-5678";

/** A client whose block lookup throws `message`: the raw-error path in runAsk. */
const throwingClient = (message: string) => () => ({
  getBlockNumber: async () => { throw new Error(message); },
}) as unknown as ArkivClient;

describe("runAsk error path (sorbet-followups T02, T07 I1)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("redacts a configured key from the raw error line, raw and URL-encoded", async () => {
    vi.stubEnv("ARKIV_API_KEY", KEY);
    const r = await runAsk(throwingClient(`POST https://rpc/${KEY}?k=${encodeURIComponent(`${KEY}/x`)} failed\nbody ${KEY}`), eq("type", "x"));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.kind).toBe("rpc");
    expect(r.error.message).toBe("POST https://rpc/<key>?k=<key>%2Fx failed");
    expect(r.error.message).not.toContain(KEY);
  });

  it("leaves an error without a key unchanged", async () => {
    const r = await runAsk(throwingClient("connection refused\nstack"), eq("type", "x"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toBe("connection refused");
  });
});

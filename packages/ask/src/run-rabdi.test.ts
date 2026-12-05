import type { AnyArkivClient } from "@arkiv-agent/core";
import { afterEach, describe, expect, it, vi } from "vitest";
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

import { describe, expect, it } from "vitest";
import { json } from "./json.ts";

const request = (encoding?: string) => new Request("http://localhost/api/x", encoding ? { headers: { "Accept-Encoding": encoding } } : {});
const big = { rows: Array.from({ length: 500 }, (_, i) => ({ id: i, name: "dataset" })) };

describe("json", () => {
  // Next 15.5.29 drops Content-Encoding from route-handler responses, so the body must stay plain (T03).
  it.each(["gzip, deflate, br", "gzip", undefined])("sends plain JSON for Accept-Encoding %s and leaves compression to Next", async (encoding) => {
    const r = await json(request(encoding), big, { headers: { "Cache-Control": "no-store" } });
    expect(r.headers.get("Content-Encoding")).toBeNull();
    expect(r.headers.get("Content-Type")).toBe("application/json");
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(await r.json()).toEqual(big);
  });
  it("keeps the status", async () => {
    const small = await json(request("gzip"), { error: "not found" }, { status: 404 });
    expect(small.status).toBe(404);
    expect(await small.json()).toEqual({ error: "not found" });
  });
});

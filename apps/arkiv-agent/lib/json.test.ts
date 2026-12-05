import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { json } from "./json.ts";

const request = (encoding?: string) => new Request("http://localhost/api/x", encoding ? { headers: { "Accept-Encoding": encoding } } : {});
const big = { rows: Array.from({ length: 500 }, (_, i) => ({ id: i, name: "dataset" })) };

describe("json", () => {
  it("gzips a large body for a caller that accepts gzip", async () => {
    const r = await json(request("gzip, deflate, br"), big, { headers: { "Cache-Control": "no-store" } });
    expect(r.headers.get("Content-Encoding")).toBe("gzip");
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    const bytes = Buffer.from(await r.arrayBuffer());
    expect(bytes.length).toBeLessThan(JSON.stringify(big).length / 4);
    expect(JSON.parse(gunzipSync(bytes).toString())).toEqual(big);
  });
  it("sends plain JSON to a caller that doesn't, and for small bodies", async () => {
    expect((await json(request(), big)).headers.get("Content-Encoding")).toBeNull();
    const small = await json(request("gzip"), { error: "not found" }, { status: 404 });
    expect(small.headers.get("Content-Encoding")).toBeNull();
    expect(small.status).toBe(404);
    expect(await small.json()).toEqual({ error: "not found" });
  });

  it.each(["gzip;q=0", "br, GZIP ; q=0.000", "*;q=1, gzip;q=0", "gzip, gzip;q=0", "x-gzip"])(
    "sends plain JSON for Accept-Encoding %s",
    async (encoding) => {
      const response = await json(request(encoding), big);
      expect(response.headers.get("Content-Encoding")).toBeNull();
      expect(await response.json()).toEqual(big);
    },
  );

  it("gzips a caller's explicit positive weight", async () => {
    expect((await json(request("br, GZip; q=0.5"), big)).headers.get("Content-Encoding")).toBe("gzip");
  });
});

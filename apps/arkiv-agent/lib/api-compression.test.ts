import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// T16 (A46): API JSON is gzipped only because middleware.ts sets its Content-Type first (see lib/json.ts).
// These keep that true as routes come and go.

const API = join(import.meta.dirname, "../app/api");
const routes = (readdirSync(API, { recursive: true }) as string[]).filter((f) => f.endsWith("route.ts")).map((f) => join(API, f));

describe("API compression (T16)", async () => {
  const { middleware } = await import("../middleware");
  const { NextRequest } = await import("next/server");
  const req = (path: string, method = "GET", headers: Record<string, string> = {}) =>
    new NextRequest(`http://localhost:3101${path}`, { method, headers: { host: "localhost:3101", ...headers } });

  it("labels every API route JSON before its handler runs, so Next's compression takes it", () => {
    expect(routes.length).toBeGreaterThan(5);
    for (const file of routes) {
      const path = `/api/${relative(API, file).replace(/\/?route\.ts$/, "").replace(/\[[^\]]+\]/g, "x")}`;
      expect(middleware(req(`${path}?network=rabdi`)).headers.get("content-type"), path).toBe("application/json");
    }
  });

  it("never labels a POST: Next copies the header onto the request, which would defeat the CSRF content-type check", () => {
    const post = middleware(req("/api/ask", "POST", { "content-type": "text/plain;charset=UTF-8" }));
    expect(post.headers.get("content-type")).toBeNull();
    expect(middleware(req("/api/ask/run", "POST")).headers.get("content-type")).toBeNull();
  });

  it("leaves pages alone", () => {
    expect(middleware(req("/catalogue")).headers.get("content-type")).toBeNull();
    expect(middleware(req("/apiary")).headers.get("content-type")).toBeNull();
  });

  it("only lists routes that answer JSON: no streams, no hand-built bodies", () => {
    for (const file of routes) {
      const source = readFileSync(file, "utf8");
      // Bodyless responses such as a conditional 204 have no content for the middleware to label.
      expect(source, relative(API, file)).not.toMatch(/new Response\((?!\s*null\s*,)|ReadableStream|text\/event-stream|NextResponse\.(rewrite|redirect)/);
    }
  });
});

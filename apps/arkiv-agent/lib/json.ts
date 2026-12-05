import { promisify } from "node:util";
import { gzip } from "node:zlib";

/** Under this, gzip saves nothing worth the header. */
const MIN_BYTES = 1_024;
const compress = promisify(gzip);

function acceptsGzip(header: string | null): boolean {
  const entries = (header ?? "").split(",").map((entry) => entry.split(";").map((part) => part.trim().toLowerCase()));
  const gzip = entries.filter(([coding]) => coding === "gzip");
  return gzip.length > 0 && gzip.every(([, weight, extra]) => {
    if (extra !== undefined) return false;
    if (weight === undefined) return true;
    const quality = /^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(weight);
    return quality !== null && Number(quality[1]) > 0;
  });
}

/**
 * Next compresses pages itself. Compress large API responses asynchronously when the client accepts gzip.
 */
export async function json(request: Request, data: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Promise<Response> {
  const body = JSON.stringify(data);
  const headers: Record<string, string> = { "Content-Type": "application/json", Vary: "Accept-Encoding", ...init.headers };
  if (body.length < MIN_BYTES || !acceptsGzip(request.headers.get("accept-encoding"))) {
    return new Response(body, { status: init.status ?? 200, headers });
  }
  return new Response(await compress(body), { status: init.status ?? 200, headers: { ...headers, "Content-Encoding": "gzip" } });
}

/**
 * JSON for API route handlers. Next 15.5.29 strips `Content-Encoding` (and `Content-Length`,
 * `Transfer-Encoding`) from route-handler responses (send-response.js FORBIDDEN_HEADERS), so a body
 * gzipped here would reach the browser as undecodable bytes. Compression is left to `next start`,
 * which gzips responses for clients that accept it (T03).
 */
export async function json(_request: Request, data: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Vary: "Accept-Encoding", ...init.headers };
  return new Response(JSON.stringify(data), { status: init.status ?? 200, headers });
}

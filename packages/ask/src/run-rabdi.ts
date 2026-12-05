import { type AnyArkivClient, type EntityRow, err, NETWORKS, ok, queryPage, redactKeys, type Result } from "@arkiv-agent/core";
import { MAX_RESULTS } from "./query.ts";
import { type AskPage, type AskRow, ASK_TIMEOUT_MS, type RunError } from "./run.ts";

const RATE_LIMITED = "Rabdi's public endpoint is rate limiting requests. Try again in 20 s.";

/** Rabdi has no payload field (payloads are `bytes` attributes, not previewed here), so the preview is empty. */
const toRow = (e: EntityRow): AskRow => ({
  key: e.key,
  owner: e.owner ?? null,
  createdAtBlock: e.createdAt === undefined ? null : String(e.createdAt),
  expiresAtBlock: e.expiresAt === undefined ? null : String(e.expiresAt),
  attributes: Object.fromEntries((e.attributes ?? []).filter((a) => a.type !== "bytes").map((a) => [a.name, String(a.value)])),
  payloadPreview: null,
});

/**
 * Runs a rendered query live on Rabdi, one page at the head (Rabdi keeps no past state), at most
 * 100 rows, offset paging through core's `queryPage`. `cursor` is its opaque page token.
 * Same contract as runAsk: a 429 stops at once, a timeout aborts the read.
 */
export async function runAskRabdi(
  connect: (signal: AbortSignal, onResponse: (response: Response) => void) => AnyArkivClient,
  query: string,
  opts: { limit?: number; cursor?: string | null; timeoutMs?: number } = {},
): Promise<Result<AskPage, RunError>> {
  const started = performance.now();
  const timeoutMs = opts.timeoutMs ?? ASK_TIMEOUT_MS;
  const controller = new AbortController();
  let isRateLimited = false;
  const client = connect(controller.signal, (response) => {
    if (response.status !== 429) return;
    isRateLimited = true;
    controller.abort(new Error("Arkiv rate limit"));
  });
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => { controller.abort(new Error("Ask timeout")); resolve("timeout"); }, timeoutMs);
  });
  try {
    const limit = Math.min(opts.limit ?? MAX_RESULTS, MAX_RESULTS, NETWORKS.rabdi.pageSize);
    const read = queryPage(client, "rabdi", query, { fields: ["owner", "createdAt", "expiresAt", "attributes"], limit, page: opts.cursor ?? null });
    read.catch(() => {});
    const page = await Promise.race([read, timeout]);
    if (page === "timeout") return err({ kind: "timeout", message: `Rabdi didn't respond in ${Math.round(timeoutMs / 1000)} s.` });
    if (isRateLimited) return err({ kind: "rate-limited", message: RATE_LIMITED });
    if (!page.ok) return err({ kind: "rpc", message: page.error.message });
    return ok({ rows: page.value.rows.map(toRow), block: String(page.value.block), cursor: page.value.next, ms: Math.round(performance.now() - started) });
  } catch (cause) {
    if (isRateLimited) return err({ kind: "rate-limited", message: RATE_LIMITED });
    // Redacted as well as cut to one line: a thrown error can carry the keyed RPC URL (T07 I1).
    return err({ kind: "rpc", message: redactKeys(cause instanceof Error ? cause.message.split("\n")[0]! : String(cause)) });
  } finally {
    clearTimeout(timer);
  }
}

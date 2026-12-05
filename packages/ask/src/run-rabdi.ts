import { type AnyArkivClient, type EntityRow, err, NETWORKS, ok, queryPage, redactKeys, type Result } from "@arkiv-agent/core";
import { MAX_RESULTS } from "./query.ts";
import { type AskPage, type AskRow, ASK_TIMEOUT_MS, retryAfterSeconds, type RunError } from "./run.ts";

/** design/08 §Network unreachable or rate limited: the wait when the node gives no Retry-After. */
export const RABDI_DEFAULT_WAIT_S = 20;
/** The UI adds the live "Try again in N s." countdown; "public" only when no access key is set. */
export const rateLimitedMessage = (isKeyed: boolean) => (isKeyed ? "Rabdi is rate limiting requests from this app's access key." : "Rabdi's public endpoint is rate limiting requests.");
export const UNREACHABLE = "Can't reach Rabdi's node right now.";
/** What Node's fetch and its socket layer say when nothing answered (no HTTP response at all). */
const NO_ANSWER = /fetch failed|HTTP request failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ECONNRESET|EHOSTUNREACH|ENETUNREACH|ETIMEDOUT|socket hang up/i;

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
 * Runs a rendered query live on Rabdi, one page at the head (Rabdi keeps no past state), offset paging
 * through core's `queryPage`. `cursor` is its opaque page token. Pages are Rabdi's 100 rows (design/08
 * check 17) unless the plan asks for fewer than its default. Same contract as runAsk: a 429 stops at
 * once (with the node's Retry-After), a timeout aborts the read, and no answer at all is "unreachable".
 */
export async function runAskRabdi(
  connect: (signal: AbortSignal, onResponse: (response: Response) => void) => AnyArkivClient,
  query: string,
  opts: { limit?: number; cursor?: string | null; timeoutMs?: number; isKeyed?: boolean } = {},
): Promise<Result<AskPage, RunError>> {
  const started = performance.now();
  const timeoutMs = opts.timeoutMs ?? ASK_TIMEOUT_MS;
  const controller = new AbortController();
  let isRateLimited = false;
  let hasAnswer = false;
  let waitS = RABDI_DEFAULT_WAIT_S;
  // The transport retries a 429 after its Retry-After, ignoring the abort: answer on the first 429 instead.
  let onLimited = () => {};
  const limited = new Promise<"limited">((resolve) => { onLimited = () => resolve("limited"); });
  const client = connect(controller.signal, (response) => {
    hasAnswer = true;
    if (response.status !== 429) return;
    isRateLimited = true;
    waitS = retryAfterSeconds(response.headers.get("retry-after")) ?? RABDI_DEFAULT_WAIT_S;
    onLimited();
    controller.abort(new Error("Arkiv rate limit"));
  });
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => { controller.abort(new Error("Ask timeout")); resolve("timeout"); }, timeoutMs);
  });
  try {
    // The plan's default (MAX_RESULTS) means "no number asked for": a full Rabdi page.
    const limit = opts.limit === undefined || opts.limit >= MAX_RESULTS ? NETWORKS.rabdi.pageSize : Math.min(opts.limit, NETWORKS.rabdi.pageSize);
    const rateLimited = () => err({ kind: "rate-limited" as const, message: rateLimitedMessage(opts.isKeyed ?? false), retryAfterS: waitS });
    const failed = (message: string) => (!hasAnswer && NO_ANSWER.test(message) ? err({ kind: "unreachable" as const, message: UNREACHABLE }) : err({ kind: "rpc" as const, message }));
    const read = queryPage(client, "rabdi", query, { fields: ["owner", "createdAt", "expiresAt", "attributes"], limit, page: opts.cursor ?? null });
    read.catch(() => {});
    const page = await Promise.race([read, timeout, limited]);
    if (page === "limited") return rateLimited();
    if (page === "timeout") return err({ kind: "timeout", message: `Rabdi didn't respond in ${Math.round(timeoutMs / 1000)} s.` });
    if (isRateLimited) return rateLimited();
    if (!page.ok) return failed(page.error.message);
    return ok({ rows: page.value.rows.map(toRow), block: String(page.value.block), cursor: page.value.next, ms: Math.round(performance.now() - started) });
  } catch (cause) {
    if (isRateLimited) return err({ kind: "rate-limited", message: rateLimitedMessage(opts.isKeyed ?? false), retryAfterS: waitS });
    // Redacted as well as cut to one line: a thrown error can carry the keyed RPC URL (T07 I1).
    const message = redactKeys(cause instanceof Error ? cause.message.split("\n")[0]! : String(cause));
    return !hasAnswer && NO_ANSWER.test(message) ? err({ kind: "unreachable", message: UNREACHABLE }) : err({ kind: "rpc", message });
  } finally {
    clearTimeout(timer);
  }
}

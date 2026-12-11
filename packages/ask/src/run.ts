import type { Expression } from "@arkiv-network/sdk/query";
import type { ArkivClient } from "@arkiv-agent/core";
import { type Result, err, ok, redactKeys } from "@arkiv-agent/core";
import { MAX_RESULTS } from "./query.ts";

/** Ask Arkiv gives up on a page after this, so the page can say so instead of hanging. */
export const ASK_TIMEOUT_MS = 15_000;
const PREVIEW_CHARS = 120;

export type AskRow = {
  key: string;
  owner: string | null;
  createdAtBlock: string | null;
  expiresAtBlock: string | null;
  attributes: Record<string, string>;
  payloadPreview: string | null;
};

export type AskPage = { rows: AskRow[]; block: string; cursor: string | null; ms: number };
/**
 * `retryAfterS`: a rate limit's wait, from the node's Retry-After or a default; Retry stays locked
 * until it ends (design/08 check 20). `unreachable`: no answer from the node at all (check 21).
 * `gateway-timeout`: the node's gateway gave up on the query (HTTP 504, F22): narrow it, don't wait.
 */
export type RunError = { kind: "timeout" | "gateway-timeout" | "rate-limited" | "unreachable" | "rpc"; message: string; retryAfterS?: number };

const GATEWAY_TIMEOUT = "The node's gateway timed out on this query.";

/** Seconds to wait from a Retry-After header (seconds or an HTTP date), or null if it has none. */
export function retryAfterSeconds(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const s = header.trim();
  if (/^\d+$/.test(s)) return Math.min(3600, Number(s));
  const at = Date.parse(s);
  return Number.isNaN(at) ? null : Math.min(3600, Math.max(0, Math.ceil((at - now) / 1000)));
}

const RATE_LIMITED = "Arkiv's free query budget is used up for now (HTTP 429). Try again in a few minutes, or set ARKIV_API_KEY for a monthly quota.";

type SdkEntity = {
  key?: string;
  owner?: string;
  createdAt?: bigint | number;
  expiresAt?: bigint | number;
  attributes?: Readonly<Record<string, { type: string; value: unknown }>>;
  payload?: Uint8Array;
  contentType?: string;
};

function preview(payload: Uint8Array | undefined, contentType: string | undefined): string | null {
  if (!payload?.length) return null;
  const isText = !contentType || /^(text\/|application\/(json|xml|.*\+json))/.test(contentType);
  if (!isText) return `${payload.length.toLocaleString("en")} bytes of ${contentType}`;
  // Untrusted text from the chain: shown as text only, capped.
  return new TextDecoder("utf-8", { fatal: false }).decode(payload.subarray(0, PREVIEW_CHARS * 4)).slice(0, PREVIEW_CHARS);
}

const toRow = (e: SdkEntity): AskRow => ({
  key: e.key ?? "",
  owner: e.owner ?? null,
  createdAtBlock: e.createdAt === undefined ? null : String(e.createdAt),
  expiresAtBlock: e.expiresAt === undefined ? null : String(e.expiresAt),
  attributes: Object.fromEntries(Object.entries(e.attributes ?? {}).filter(([, v]) => v.type !== "bytes").map(([k, v]) => [k, String(v.value)])),
  payloadPreview: preview(e.payload, e.contentType),
});

/**
 * Runs a compiled query live on Arkiv, read-only (public client, `arkiv_query` only), one page at
 * a pinned block. Later pages pass the block and cursor back so they read the same state.
 * `connect` builds a client bound to an abort signal: on timeout the read is aborted, not abandoned.
 */
export async function runAsk(
  connect: (signal: AbortSignal, onResponse: (response: Response) => void) => ArkivClient,
  expression: Expression,
  opts: { limit?: number; cursor?: string | null; block?: string | null; timeoutMs?: number } = {},
): Promise<Result<AskPage, RunError>> {
  const started = performance.now();
  const timeoutMs = opts.timeoutMs ?? ASK_TIMEOUT_MS;
  const controller = new AbortController();
  // A 429 is an answer, not silence: stop at once and say so, instead of retrying into the timeout.
  let isRateLimited = false;
  // A 504 is the gateway giving up on a broad or historical query (F22): stop, don't retry into it.
  let isGatewayTimeout = false;
  const client = connect(controller.signal, (response) => {
    if (response.status === 429) isRateLimited = true;
    else if (response.status === 504) isGatewayTimeout = true;
    else return;
    controller.abort(new Error(isRateLimited ? "Arkiv rate limit" : "Gateway timeout"));
  });
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => { controller.abort(new Error("Ask timeout")); resolve("timeout"); }, timeoutMs);
  });
  try {
    const read = (async () => {
      const block = opts.block ? BigInt(opts.block) : await client.getBlockNumber();
      let q = client
        .select({ key: true, owner: true, createdAt: true, expiresAt: true, attributes: true, payload: true, contentType: true })
        .where(expression)
        .atBlock(block)
        .limit(Math.min(opts.limit ?? MAX_RESULTS, MAX_RESULTS));
      if (opts.cursor) q = q.cursor(opts.cursor);
      return q.fetch();
    })();
    read.catch(() => {}); // after a timeout the aborted read rejects; nobody is waiting for it
    const page = await Promise.race([read, timeout]);
    if (page === "timeout") return err({ kind: "timeout", message: `Arkiv didn't respond in ${Math.round(timeoutMs / 1000)} s.` });
    return ok({
      rows: (page.entities as unknown as SdkEntity[]).map(toRow),
      block: String(page.blockNumber),
      cursor: page.cursor ?? null,
      ms: Math.round(performance.now() - started),
    });
  } catch (cause) {
    if (isRateLimited) return err({ kind: "rate-limited", message: RATE_LIMITED });
    if (isGatewayTimeout) return err({ kind: "gateway-timeout", message: GATEWAY_TIMEOUT });
    return err({ kind: "rpc", message: redactKeys(cause instanceof Error ? cause.message.split("\n")[0]! : String(cause)) });
  } finally {
    clearTimeout(timer);
  }
}

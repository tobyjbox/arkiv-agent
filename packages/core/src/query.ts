// One `arkiv_query` path for both networks; callers ask for fields and a page, and each network's
// limits and paging stay in here. Probed 2026-12-04 (T01, T03):
// - Tiramisu: up to 200 rows; `payload`/`contentType` selectable; pages with a cursor bound to a
//   block (`atBlock`), and past blocks are kept, so a page-through reads one consistent block.
// - Rabdi: up to 100 rows; no payload fields; keeps no past state (`atBlock` behind the head
//   fails with -32006) and a cursor breaks when the head moves (every ~2 s), so it pages by
//   offset over `ORDER BY $key ASC` at the head, as SDK 1.0 does.
import { isValidAttributeName, str } from "@arkiv-network/sdk";
import type { AnyArkivClient } from "./client.ts";
import { NETWORKS, type NetworkId, redactKeys } from "./network.ts";
import { decodeToken, encodeToken, fingerprint, type Position } from "./page-token.ts";
import { err, ok, type Result } from "./result.ts";
import { type EntityRow, type Field, type Hex, RpcEntity, RpcPage, toRow } from "./rows.ts";

export type QueryError =
  | { kind: "query"; code: number; message: string; query: string }
  | { kind: "rpc"; message: string }
  | { kind: "page"; message: string };

/** `block` is the block this page was read at (on Rabdi, pages of one page-through can differ by a few blocks). */
export type Page = { rows: EntityRow[]; block: bigint; next: string | null };

export type PageRequest = {
  fields?: readonly Field[];
  /** Rows per page, capped at the network's maximum (Tiramisu 200, Rabdi 100). Default: that maximum. */
  limit?: number;
  /** Read at this block. Only on a network that keeps past state (Tiramisu); default the head. */
  block?: bigint;
  /** `next` from the previous page of the same query, fields and limit. */
  page?: string | null;
};

/** The `select` a network accepts: `payload`/`contentType` only where the node has them. */
export function selectFor(network: NetworkId, fields: readonly Field[]): Record<string, boolean> {
  const { hasPayloadFields } = NETWORKS[network];
  return Object.fromEntries([["key", true], ...fields.filter((f) => hasPayloadFields || (f !== "payload" && f !== "contentType")).map((f) => [f, true])]);
}

/** The query as sent: offset paging needs a stable order, so it sorts by key unless the query already sorts. */
export const pagedQuery = (network: NetworkId, query: string) =>
  NETWORKS[network].paging === "offset" && !/\bORDER\s+BY\b/i.test(query) ? `${query} ORDER BY $key ASC` : query;

/** Raw JSON-RPC on either client (their typed `request`s do not unify). Arkiv methods are not in viem's schema. */
type Requester = { request(args: { method: string; params: readonly unknown[] }): Promise<unknown> };
const call = (client: AnyArkivClient, method: string, params: readonly unknown[]) => (client as unknown as Requester).request({ method, params });

/** The node's own message (viem's `details`), never viem's full text, which repeats the URL and request body. */
function errorOf(cause: unknown, query: string): QueryError {
  type E = { code?: number; details?: string; shortMessage?: string; message?: string; cause?: unknown };
  let code: number | undefined;
  let details: string | undefined;
  for (let e = cause as E | undefined, depth = 0; e && depth < 5; e = e.cause as E | undefined, depth++) {
    code ??= typeof e.code === "number" ? e.code : undefined;
    details ??= e.details;
  }
  const top = cause as E;
  const message = redactKeys(details ?? top?.shortMessage ?? top?.message ?? String(cause));
  return code !== undefined && code <= -32000 && code >= -32099 ? { kind: "query", code, message, query: redactKeys(query) } : { kind: "rpc", message };
}

/** One page of a rendered query on either network. */
export async function queryPage(client: AnyArkivClient, network: NetworkId, query: string, req: PageRequest = {}): Promise<Result<Page, QueryError>> {
  const net = NETWORKS[network];
  const limit = Math.max(1, Math.min(net.pageSize, Math.floor(req.limit ?? net.pageSize)));
  const select = selectFor(network, req.fields ?? []);
  const sent = pagedQuery(network, query);
  const fp = fingerprint(network, sent, JSON.stringify(select), String(limit));
  const at: Position | null = req.page ? decodeToken(req.page, fp) : null;
  if (req.page && !at) return err({ kind: "page", message: "This page token belongs to another query, field list or page size." });
  if (req.block !== undefined && !net.keepsPastState) return err({ kind: "page", message: `${net.name} keeps no past state, so it can only be read at the head.` });
  const block = at?.mode === "cursor" ? at.block : req.block;
  const options = {
    select, limit: `0x${limit.toString(16)}`,
    ...(block !== undefined && { atBlock: `0x${block.toString(16)}` }),
    ...(at?.mode === "cursor" && { cursor: at.cursor }),
    ...(at?.mode === "offset" && at.offset > 0 && { offset: `0x${at.offset.toString(16)}` }),
  };
  let raw: unknown;
  try {
    raw = await call(client, "arkiv_query", [sent, options]);
  } catch (cause) {
    return err(errorOf(cause, sent));
  }
  const parsed = RpcPage.safeParse(raw);
  if (!parsed.success) return err({ kind: "rpc", message: `Unexpected arkiv_query response: ${parsed.error.issues[0]?.message ?? "invalid"}` });
  const { data, blockNumber, cursor } = parsed.data;
  const next: Position | null = net.paging === "offset"
    ? (data.length === limit ? { mode: "offset", offset: (at?.mode === "offset" ? at.offset : 0) + limit } : null)
    : (cursor && data.length > 0 ? { mode: "cursor", cursor, block: blockNumber } : null);
  return ok({ rows: data.map(toRow), block: blockNumber, next: next && encodeToken(fp, next) });
}

/** Every page of a query, in order. Stops at the first error, after yielding the pages before it. */
export async function* queryAll(client: AnyArkivClient, network: NetworkId, query: string, req: Omit<PageRequest, "page"> = {}): AsyncGenerator<Result<Page, QueryError>> {
  let page: string | null = null;
  do {
    const r = await queryPage(client, network, query, { ...req, page });
    yield r;
    if (!r.ok) return;
    page = r.value.next;
  } while (page);
}

const RECORD_KEY = /^0x[0-9a-f]{64}$/;

/**
 * A user attribute name the query language accepts, by the SDK's own rule (`isValidAttributeName`:
 * `^[A-Za-z][A-Za-z0-9._-]*$`, at most 32 bytes, no `$`). For names read from chain data (T07 L2).
 */
export const isQueryName = (name: string): boolean => isValidAttributeName(name);

/**
 * `str('…')` for a value read from chain data, written as the SDK writes it (a quote doubled), or null
 * when a `str` can't hold it (a control character, or over 128 UTF-8 bytes): the SDK's `str` decides.
 */
export function strLiteral(value: string): string | null {
  try {
    str(value);
  } catch {
    return null;
  }
  return `str('${value.replaceAll("'", "''")}')`;
}

/**
 * A query for these record keys (\`$key = key(0x…) OR …\`), so a batch reads in one page without payloads
 * (choose the fields). Keys that aren't 32-byte hex are dropped; null when none is left. SDK 0.8 networks.
 */
export function keysQuery(keys: readonly string[]): string | null {
  const valid = [...new Set(keys.map((k) => k.toLowerCase()).filter((k) => RECORD_KEY.test(k)))];
  return valid.length ? valid.map((k) => `$key = key(${k})`).join(" OR ") : null;
}

/** One live entity by key with every field, or null when it is gone. Same reader on both networks (`arkiv_getEntity`). */
export async function getEntityRow(client: AnyArkivClient, key: Hex): Promise<Result<EntityRow | null, QueryError>> {
  let raw: unknown;
  try {
    raw = await call(client, "arkiv_getEntity", [key]);
  } catch (cause) {
    return err(errorOf(cause, `arkiv_getEntity ${key}`));
  }
  if (raw === null) return ok(null);
  const parsed = RpcEntity.safeParse(raw);
  return parsed.success ? ok(toRow(parsed.data)) : err({ kind: "rpc", message: `Unexpected arkiv_getEntity response: ${parsed.error.issues[0]?.message ?? "invalid"}` });
}

/** Live entities on the chain (`arkiv_getEntityCount`, which both nodes still serve though SDK 1.0 dropped it). */
export async function entityCount(client: AnyArkivClient): Promise<Result<bigint, QueryError>> {
  try {
    return ok(BigInt((await call(client, "arkiv_getEntityCount", [])) as string | number));
  } catch (cause) {
    return err(errorOf(cause, "arkiv_getEntityCount"));
  }
}

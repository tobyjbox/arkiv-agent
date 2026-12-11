// Genesis-seeded records (T06): the index does not hold them, so record and dataset pages read them
// live from the node. Payloads are read only for one record at a time, and decoded within limits.
import { gunzipSync } from "node:zlib";
import type { Dataset, RecordView } from "@arkiv-agent/catalogue";
import { createArkivClient, type EntityRow, getEntityRow, type Hex, isQueryName, keysQuery, queryPage, strLiteral } from "@arkiv-agent/core";
import type { RecordDetail } from "@arkiv-agent/db";
import type { NetworkId } from "./network";

/** Largest stored payload we decode, and the most a decode may produce (a gzip bomb stops here). */
export const PAYLOAD_MAX_BYTES = 2 * 1024 * 1024;
export const DECODED_MAX_BYTES = 8 * 1024 * 1024;
/** Characters of decoded text sent to the page. */
export const PREVIEW_CHARS = 4_000;
const TIMEOUT_MS = 10_000;

export type DecodedPayload =
  | { ok: true; bytes: number; decodedBytes: number; text: string | null; truncated: boolean }
  | { ok: false; bytes: number; reason: "too large" | "not gzip" | "decoded too large" };

/** A payload as text: gunzipped when the record says `contentencoding = gzip`, within the limits above. */
export function decodePayload(hex: string, encoding: string | null): DecodedPayload {
  const bytes = Math.max(0, (hex.length - 2) / 2);
  if (bytes > PAYLOAD_MAX_BYTES) return { ok: false, bytes, reason: "too large" };
  let raw = Buffer.from(hex.slice(2), "hex");
  if (encoding === "gzip") {
    try {
      raw = gunzipSync(raw, { maxOutputLength: DECODED_MAX_BYTES });
    } catch (cause) {
      return { ok: false, bytes, reason: (cause as { code?: string }).code === "ERR_BUFFER_TOO_LARGE" ? "decoded too large" : "not gzip" };
    }
  }
  const text = new TextDecoder("utf-8", { fatal: true });
  let decoded: string | null;
  try {
    decoded = text.decode(raw);
  } catch {
    decoded = null; // binary (bytecode, blobs): the page shows the size only
  }
  return { ok: true, bytes, decodedBytes: raw.length, text: decoded?.slice(0, PREVIEW_CHARS) ?? null, truncated: (decoded?.length ?? 0) > PREVIEW_CHARS };
}

const client = (network: NetworkId) => createArkivClient(network as "sorbet", { retryCount: 1, signal: AbortSignal.timeout(TIMEOUT_MS) });
const attr = (row: EntityRow, name: string) => {
  const v = row.attributes?.find((a) => a.name === name)?.value;
  return v === undefined ? null : String(v);
};
const text = (v: unknown) => (typeof v === "bigint" ? v.toString() : String(v));

export type SeededQuery = { query: string } | { skip: "no discriminator" | "unsafe name" | "unsafe value" };

/**
 * The node query for a seeded dataset's records: its discriminator, among records seeded at genesis.
 * Both parts come from chain data (via the seed profile), so the name must match the attribute-name
 * grammar and the value must be a valid `str`, quotes doubled, both by the SDK's rules (security T07 L2).
 * Otherwise the query isn't built and the live list is skipped.
 */
export function seededQueryFor(d: Pick<Dataset, "discriminator">): SeededQuery {
  if (!d.discriminator) return { skip: "no discriminator" };
  const { name, value } = d.discriminator;
  if (!isQueryName(name)) return { skip: "unsafe name" };
  const literal = strLiteral(value);
  if (!literal) return { skip: "unsafe value" };
  return { query: `$createdAt = u64(0) AND ${name} = ${literal}` };
}

/** The query, or null when there is none to run. */
export function seededQuery(d: Pick<Dataset, "discriminator">): string | null {
  const q = seededQueryFor(d);
  return "query" in q ? q.query : null;
}

/** Shown under the records heading when a seeded dataset's live list was skipped for an unsafe discriminator. */
export const SKIPPED_NOTE = "ArkivAgent didn't read this dataset's records from the node: its grouping attribute has a name or value it can't put safely into a query.";

/** One page of a seeded dataset's records, as the node lists them (no order: "a page of", not "newest"). */
export async function seededRecords(network: NetworkId, d: Dataset, limit = 20): Promise<RecordView[]> {
  const query = seededQuery(d);
  if (!query) return [];
  const res = await queryPage(client(network), network, query, { fields: ["owner", "attributes", "expiresAt"], limit });
  if (!res.ok) return [];
  return res.value.rows.map((r) => ({
    key: r.key.toLowerCase(), owner: (r.owner ?? "").toLowerCase(), status: "live" as const, createdAtBlock: 0, expiresAt: null,
    attributes: (r.attributes ?? []).map((a) => ({ name: a.name, value: text(a.value) })), payloadPreview: null,
  }));
}

/**
 * A seeded record for the record summary. `neverExpires`: its expiry is the u64 maximum (seeded records
 * never expire), kept exact here because `expiresAt` as a number would round it. The payload isn't in
 * it: the summary asks for it separately (`seededPayload`), so the attributes show at once (design/11 §4).
 */
export type SeededRecordDetail = RecordDetail & { seeded: true; neverExpires: boolean };

/** Expiries at or above 2^63 blocks mean "never" (the node stores the u64 maximum). */
export const NEVER_EXPIRES = 2n ** 63n;

/** One seeded record from the node without its payload; null when the node has no such live record. */
export async function seededRecordDetail(network: NetworkId, key: string): Promise<SeededRecordDetail | null> {
  const query = keysQuery([key]);
  if (!query) return null;
  const res = await queryPage(client(network), network, query, { fields: ["owner", "creator", "createdAt", "updatedAt", "expiresAt", "attributes", "contentType"], limit: 1 });
  if (!res.ok) throw new Error(res.error.message);
  const r = res.value.rows[0];
  if (!r) return null;
  const neverExpires = (r.expiresAt ?? 0n) >= NEVER_EXPIRES;
  return {
    key: r.key.toLowerCase(), owner: (r.owner ?? "").toLowerCase(), creator: (r.creator ?? r.owner ?? "").toLowerCase(), status: "live",
    createdAtBlock: Number(r.createdAt ?? 0n), createdTx: "", createdOp: 0, updatedAtBlock: Number(r.updatedAt ?? 0n),
    expiresAt: neverExpires ? 0 : Number(r.expiresAt ?? 0n), deletedAtBlock: null, contentType: r.contentType ?? null,
    payloadBytes: null, payloadPreview: null,
    attributes: (r.attributes ?? []).map((a) => ({ name: a.name, type: a.type, value: text(a.value) })).sort((a, b) => a.name.localeCompare(b.name)),
    patches: [], createFee: null, seeded: true, neverExpires,
  };
}

/** A seeded record's payload, read on demand (design/11 §4): decoded within limits, `gone` when the node has no such record. */
export type SeededPayload = { state: "loaded"; payload: DecodedPayload | null } | { state: "gone" };

export async function seededPayload(network: NetworkId, key: string): Promise<SeededPayload> {
  const res = await getEntityRow(client(network), key as Hex);
  if (!res.ok) throw new Error(res.error.message);
  if (!res.value) return { state: "gone" };
  const r = res.value;
  return { state: "loaded", payload: r.payload ? decodePayload(r.payload, attr(r, "contentencoding")) : null };
}

const pages = new Map<string, { at: number; rows: Promise<RecordView[]> }>();
const PAGE_TTL_MS = 60_000;

/**
 * A dataset's records for its page: the index's newest first, then, for a seeded dataset, one page read
 * from the node (cached a minute per dataset, as the page refetches on every feed change).
 */
export async function withSeededRecords<T extends { dataset: Dataset; records: RecordView[] }>(network: NetworkId, detail: T, limit = 20): Promise<T & { seededSkipped?: true }> {
  if (!detail.dataset.seeded || detail.records.length >= limit) return detail;
  const q = seededQueryFor(detail.dataset);
  if ("skip" in q) return q.skip === "no discriminator" ? detail : { ...detail, seededSkipped: true };
  const id = `${network}:${detail.dataset.id}`;
  let hit = pages.get(id);
  if (!hit || Date.now() - hit.at > PAGE_TTL_MS) {
    hit = { at: Date.now(), rows: seededRecords(network, detail.dataset, limit).catch(() => []) };
    pages.set(id, hit);
  }
  const seeded = (await hit.rows).filter((r) => !detail.records.some((x) => x.key === r.key));
  return { ...detail, records: [...detail.records, ...seeded].slice(0, limit) };
}

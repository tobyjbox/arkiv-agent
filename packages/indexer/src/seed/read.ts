// Reads one partition of a genesis-seeded network (a query that only uses fast equality predicates,
// docs/sorbet-size-spike.md) page by page at one pinned block, as profiler records.
import { type AnyArkivClient, type EntityRow, type NetworkId, queryPage } from "@arkiv-agent/core";
import type { SeedRecord } from "./profile.ts";

/** `next` is the cursor after this page (null: the partition is done), for resuming. */
export type SeedPage = { records: SeedRecord[]; ms: number; bytes: number; next: string | null };

/** Canonical attribute text, as the index stores it: decimal numbers, lowercase hex, raw strings. */
export const canonical = (value: unknown) => (typeof value === "bigint" ? value.toString() : typeof value === "string" && value.startsWith("0x") ? value.toLowerCase() : String(value));

export function toSeedRecord(row: EntityRow): SeedRecord {
  const payloadBytes = row.payload === undefined || row.payload === null ? null : (row.payload.length - 2) / 2;
  return {
    key: row.key.toLowerCase(), owner: (row.owner ?? "0x").toLowerCase(), payloadBytes,
    attrs: (row.attributes ?? []).map((a) => ({ name: a.name, type: a.type, value: canonical(a.value) })),
  };
}

/** The pages of `query` at `block`, until the node has no more or `maxPages` is reached. */
export async function* readPartition(client: AnyArkivClient, network: NetworkId, query: string, block: bigint, { maxPages = Infinity, payload = false, page: start = null as string | null } = {}): AsyncGenerator<SeedPage> {
  let page: string | null = start;
  for (let n = 0; n < maxPages; n++) {
    const t0 = performance.now();
    const res = await queryPage(client, network, query, { fields: ["owner", "attributes", ...(payload ? (["payload"] as const) : [])], block, page });
    if (!res.ok) throw new Error(`seed partition "${query}": ${res.error.message}`);
    const records = res.value.rows.map(toSeedRecord);
    page = res.value.next;
    yield { records, ms: performance.now() - t0, bytes: JSON.stringify(res.value.rows, (_, v) => (typeof v === "bigint" ? String(v) : v)).length, next: page };
    if (!page) return;
  }
}

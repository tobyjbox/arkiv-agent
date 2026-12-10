// The verified-contract browser (T06, option E): seeded contracts filtered by chain, compiler or name,
// newest verified first, from the seed facet table the profiler writes (packages/indexer/src/seed).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { openSqlite, type Sqlite, seedDir } from "@arkiv-agent/db";

type NetworkId = Parameters<typeof seedDir>[0] & string;
export type ContractFilter = { chainid?: number; compiler?: string; name?: string };
export type ContractRow = { key: string; chainid: number | null; name: string | null; compilerversion: string | null; address: string | null; verifiedat: number | null; matchid: number | null };

export const CONTRACTS_PAGE = 50;
/** Deepest page served: the browser filters rather than scrolls through millions. */
export const CONTRACTS_MAX_OFFSET = 1_000;
const dbs = new Map<string, Sqlite | null>();

function facetDb(network: NetworkId): Sqlite | null {
  const path = join(seedDir(network), "seed-facets.db");
  if (!dbs.has(path)) {
    if (!existsSync(path)) return null;
    const db = openSqlite(path);
    db.pragma("query_only = ON");
    dbs.set(path, db);
  }
  return dbs.get(path) ?? null;
}

const hex = (b: Buffer | null) => (b ? `0x${b.toString("hex")}` : null);

/** One page of seeded verified contracts; null when the network has no facet table. */
export function seededContracts(network: NetworkId, filter: ContractFilter = {}, offset = 0): { rows: ContractRow[]; offset: number; more: boolean } | null {
  const db = facetDb(network);
  if (!db) return null;
  const idOf = (text: string | undefined) => (text === undefined ? undefined : ((db.prepare("SELECT id FROM SeedDict WHERE text = ?").get(text) as { id: number } | undefined)?.id ?? -1));
  const where: string[] = [];
  const args: (number | string)[] = [];
  const kind = idOf("verified_contract");
  if (kind !== undefined) { where.push("f.kind = ?"); args.push(kind); }
  if (filter.chainid !== undefined) { where.push("f.chainid = ?"); args.push(filter.chainid); }
  const compiler = idOf(filter.compiler);
  if (compiler !== undefined) { where.push("f.compilerversion = ?"); args.push(compiler); }
  const name = idOf(filter.name);
  if (name !== undefined) { where.push("f.name = ?"); args.push(name); }
  const start = Math.min(Math.max(0, Math.floor(offset)), CONTRACTS_MAX_OFFSET);
  const rows = db.prepare(`SELECT f.key, f.chainid, n.text AS name, c.text AS compilerversion, f.address, f.verifiedat, f.matchid
    FROM SeedFacet f LEFT JOIN SeedDict n ON n.id = f.name LEFT JOIN SeedDict c ON c.id = f.compilerversion
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY f.verifiedat DESC LIMIT ? OFFSET ?`)
    .all(...args, CONTRACTS_PAGE + 1, start) as (Omit<ContractRow, "key" | "address"> & { key: Buffer; address: Buffer | null })[];
  return {
    rows: rows.slice(0, CONTRACTS_PAGE).map((r) => ({ ...r, key: hex(r.key)!, address: hex(r.address) })),
    offset: start, more: rows.length > CONTRACTS_PAGE && start + CONTRACTS_PAGE <= CONTRACTS_MAX_OFFSET,
  };
}

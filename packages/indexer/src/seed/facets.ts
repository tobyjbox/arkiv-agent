// Seed facet rows (docs/sorbet-size-spike.md, option E): one compact row per seeded record with the
// Sourcify fields the local browser filters on; text goes through a dictionary, keys and addresses
// are stored as bytes. Trial shape: T06 turns the tables into a Prisma migration.
import type { Sqlite } from "@arkiv-agent/db";
import type { SeedRecord } from "./profile.ts";

export const FACET_SQL = `
CREATE TABLE IF NOT EXISTS SeedDict (id INTEGER PRIMARY KEY, text TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS SeedFacet (
  key BLOB PRIMARY KEY, kind INT, chainid INT, matchid INT, verifiedat INT, compilerversion INT, name INT, address BLOB
) WITHOUT ROWID;`;

/**
 * Read paths of the verified-contract browser, made once the run has written every row (building them
 * while writing would slow each page). Newest verified first within each filter.
 */
export const FACET_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS SeedFacet_verifiedat ON SeedFacet (verifiedat DESC);
CREATE INDEX IF NOT EXISTS SeedFacet_name ON SeedFacet (name, verifiedat DESC);
CREATE INDEX IF NOT EXISTS SeedFacet_compiler ON SeedFacet (compilerversion, verifiedat DESC);
CREATE INDEX IF NOT EXISTS SeedFacet_chain ON SeedFacet (chainid, verifiedat DESC);`;

const bytes = (hex: string | undefined) => (hex?.startsWith("0x") ? Buffer.from(hex.slice(2), "hex") : null);
const int = (v: string | undefined) => (v === undefined || !/^\d+$/.test(v) ? null : Number(v));

export function createFacetWriter(db: Sqlite) {
  db.exec(FACET_SQL);
  const ids = new Map<string, number>((db.prepare("SELECT text, id FROM SeedDict").all() as { text: string; id: number }[]).map((r) => [r.text, r.id]));
  const addText = db.prepare("INSERT INTO SeedDict (id, text) VALUES (?, ?)");
  const put = db.prepare("INSERT OR REPLACE INTO SeedFacet VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const id = (text: string | undefined) => {
    if (text === undefined) return null;
    let n = ids.get(text);
    if (n === undefined) { n = ids.size + 1; ids.set(text, n); addText.run(n, text); }
    return n;
  };
  /** Writes one page's records in one transaction. */
  const write = db.transaction((records: readonly SeedRecord[]) => {
    for (const r of records) {
      const v = (name: string) => r.attrs.find((a) => a.name === name)?.value;
      put.run(bytes(r.key), id(v("kind")), int(v("chainid")), int(v("matchid")), int(v("verifiedat")), id(v("compilerversion")), id(v("name")), bytes(v("address")));
    }
  });
  return { write };
}

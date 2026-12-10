// Throwaway (T08, sorbet-support): load a real sample of Sorbet's seeded rows into scratch SQLite files
// in several layouts and measure each table and index with dbstat, then scale to 15.7M rows.
// Run from packages/indexer (module resolution): copy in, tsx <copy> <sample.jsonl> <scratch dir>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { openSqlite } from "@arkiv-agent/db";
import type { Hex } from "viem";
import { type Attr, payloadPreview, schemaSig, valueText } from "./src/attributes.ts";

const [samplePath, dir] = process.argv.slice(2) as [string, string];
const TOTAL = 15_712_156;
const MIGRATIONS = join(import.meta.dirname, "../db/prisma/migrations");
type Row = { key: Hex; owner: Hex; creator: Hex; createdAt: Hex; updatedAt: Hex; expiresAt: Hex; creationFlags: { raw: number }; contentType: string; payload: Hex; attributes: { name: string; type: string; value: string }[] };
const kinds = (process.argv[4] ?? "").split(",").filter(Boolean);
const all: Row[] = readFileSync(samplePath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const rows = kinds.length ? all.filter((r) => kinds.includes(r.attributes.find((a) => a.name === "kind")?.value ?? "")) : all;
const attrsOf = (r: Row) => new Map<string, Attr>(r.attributes.map((a) => [a.name, { type: a.type as Attr["type"], value: a.type === "str" ? a.value : valueText(a.type as never, a.value as Hex) }]));

function fresh(name: string) {
  const db = openSqlite(join(dir, `${name}.db`));
  db.pragma("journal_mode = DELETE");
  for (const m of readdirSync(MIGRATIONS).filter((d) => !d.endsWith(".toml")).sort()) db.exec(readFileSync(join(MIGRATIONS, m, "migration.sql"), "utf8"));
  return db;
}
type Db = ReturnType<typeof fresh>;

function entities(db: Db, { preview, attributes }: { preview: boolean; attributes: boolean }) {
  const e = db.prepare(`INSERT INTO Entity (key, owner, creator, createdAtBlock, createdTx, createdOp, updatedAtBlock, expiresAt, status, creationFlags, contentType, payloadBytes, payloadPreview, schemaSig, decodedBlock)
    VALUES (?, ?, ?, 0, '', 0, ?, ?, 'live', ?, ?, ?, ?, ?, 0)`);
  const a = db.prepare("INSERT INTO Attribute (entityKey, name, type, value, indexed) VALUES (?, ?, ?, ?, 1)");
  db.transaction(() => {
    for (const r of rows) {
      const attrs = attrsOf(r);
      const payload = Buffer.from(r.payload.slice(2), "hex");
      e.run(r.key, r.owner.toLowerCase(), r.creator.toLowerCase(), Number(BigInt(r.updatedAt)), BigInt(r.expiresAt).toString(), r.creationFlags.raw, r.contentType, payload.length, preview ? payloadPreview(payload) : null, schemaSig(attrs));
      if (attributes) for (const [n, v] of attrs) a.run(r.key, n, v.type, v.value);
    }
  })();
}

/** Tailored: per dataset, counts and facets the catalogue shows, plus a few example rows; no per-entity rows. */
function summary(db: Db) {
  const sets = new Map<string, { n: number; attrs: Map<string, Map<string, number>>; examples: Row[] }>();
  for (const r of rows) {
    const attrs = attrsOf(r);
    const sig = schemaSig(attrs);
    const s = sets.get(sig) ?? { n: 0, attrs: new Map(), examples: [] };
    s.n++;
    if (s.examples.length < 3) s.examples.push({ ...r, payload: "0x" });
    for (const [n, v] of attrs) { const m = s.attrs.get(n) ?? new Map(); m.set(v.value, (m.get(v.value) ?? 0) + 1); s.attrs.set(n, m); }
    sets.set(sig, s);
  }
  const put = db.prepare("INSERT INTO Aggregate (key, value, indexedBlock, computedAtMs) VALUES (?, ?, 0, 0)");
  for (const [sig, s] of sets) {
    const facets = Object.fromEntries([...s.attrs].map(([n, m]) => [n, { distinct: m.size, top: [...m].sort((x, y) => y[1] - x[1]).slice(0, 20) }]));
    put.run(`sorbet:dataset:${sig}`, JSON.stringify({ n: s.n, facets, examples: s.examples }));
  }
  return sets.size;
}

/** Tailored facet table: one compact row per seeded entity with the Sourcify facets as small ints/blobs (dictionaries for text). */
function facets(db: Db) {
  db.exec(`CREATE TABLE Dict (id INTEGER PRIMARY KEY, text TEXT UNIQUE);
    CREATE TABLE SeededFacet (key BLOB PRIMARY KEY, kind INT, chainid INT, matchid INT, verifiedat INT, compilerversion INT, name INT, address BLOB) WITHOUT ROWID;`);
  const dict = new Map<string, number>();
  const id = (t: string | undefined) => { if (t === undefined) return null; let i = dict.get(t); if (i === undefined) { i = dict.size + 1; dict.set(t, i); db.prepare("INSERT INTO Dict VALUES (?, ?)").run(i, t); } return i; };
  const put = db.prepare("INSERT INTO SeededFacet VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  db.transaction(() => {
    for (const r of rows) {
      const a = attrsOf(r); const v = (n: string) => a.get(n)?.value;
      const num = (n: string) => (v(n) === undefined ? null : Number(v(n)));
      put.run(Buffer.from(r.key.slice(2), "hex"), id(v("kind")), num("chainid"), num("matchid"), num("verifiedat"), id(v("compilerversion")), id(v("name")), v("address") ? Buffer.from(v("address")!.slice(2), "hex") : null);
    }
  })();
}

/** Per-object sizes (bytes) from dbstat, for the tables and indexes the layout uses. */
function measure(name: string, db: Db) {
  db.exec("VACUUM");
  const sizes = db.prepare("SELECT name, SUM(pgsize) AS bytes FROM dbstat GROUP BY name HAVING bytes > 8192 ORDER BY bytes DESC").all() as { name: string; bytes: number }[];
  const file = statSync(join(dir, `${name}.db`)).size;
  const perRow = file / rows.length;
  console.log(JSON.stringify({ layout: name, sampleRows: rows.length, fileBytes: file, bytesPerRow: Math.round(perRow), projectedGB: +((perRow * TOTAL) / 1e9).toFixed(2), objects: Object.fromEntries(sizes.map((s) => [s.name, s.bytes])) }));
}

const layouts: [string, (db: Db) => void][] = [
  ["full-rows", (db) => entities(db, { preview: true, attributes: true })],
  ["rows-no-preview", (db) => entities(db, { preview: false, attributes: true })],
  ["entity-only", (db) => entities(db, { preview: false, attributes: false })],
  ["facet-table", (db) => facets(db)],
  ["summary-only", (db) => { console.log(JSON.stringify({ datasets: summary(db) })); }],
];
for (const [name, load] of layouts) { const db = fresh(name); load(db); measure(name, db); db.close(); }
const attrCount = rows.reduce((n, r) => n + r.attributes.length, 0);
const payload = rows.reduce((n, r) => n + (r.payload.length - 2) / 2, 0);
console.log(JSON.stringify({ attrsPerRow: +(attrCount / rows.length).toFixed(1), payloadBytesPerRow: Math.round(payload / rows.length), owners: new Set(rows.map((r) => r.owner)).size }));

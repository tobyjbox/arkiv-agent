import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { schemaHistory } from "../src/schema-history.ts";
import { openSqlite } from "../src/sqlite.ts";

const MIGRATIONS = join(import.meta.dirname, "../prisma/migrations");
function migratedDb() {
  const db = openSqlite(join(mkdtempSync(join(tmpdir(), "arkiv-agent-hist-")), "arkiv-agent.db"));
  for (const dir of readdirSync(MIGRATIONS).filter((d) => !d.endsWith(".toml")).sort()) db.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
  return db;
}

describe("schemaHistory (classification-enhance S2)", () => {
  it("names the tagged schemas and fields of decoded records gone before the window, never their values", () => {
    const db = migratedDb();
    try {
      const entity = db.prepare(`INSERT INTO "Entity" (key, owner, creator, "createdAtBlock", "createdTx", "createdOp", "updatedAtBlock", "expiresAt", status, "creationFlags", "decodedBlock") VALUES (?, ?, ?, ?, '0x', 0, ?, 0, ?, 0, ?)`);
      const attr = db.prepare(`INSERT INTO "Attribute" ("entityKey", name, type, value) VALUES (?, ?, ?, ?)`);
      const add = (key: string, creator: string, block: number, status: string, decoded: number | null, attrs: [string, string, string][]) => {
        entity.run(key, creator, creator, block, block, status, decoded);
        for (const [name, type, value] of attrs) attr.run(key, name, type, value);
      };
      add("k1", "0xAA", 100, "expired", 101, [["arkiv.schema", "str", "ns.bid"], ["amount", "u256", "5"], ["reason", "str", "secret text"]]);
      add("k2", "0xAA", 120, "deleted", 121, [["arkiv.schema", "str", "ns.bid"], ["amount", "u256", "7"]]);
      add("k3", "0xAA", 900, "expired", 901, [["arkiv.schema", "str", "ns.recent"], ["a", "str", "x"]]); // inside the window
      add("k4", "0xAA", 100, "live", 101, [["arkiv.schema", "str", "ns.live"]]); // still live: the catalogue has it
      add("k5", "0xBB", 100, "expired", null, [["arkiv.schema", "str", "ns.undecoded"]]); // never decoded
      add("k6", "0xBB", 100, "expired", 101, [["kind", "str", "untagged"]]); // no arkiv.schema tag
      expect(schemaHistory(500, db)).toEqual([
        { creator: "0xaa", schema: "ns.bid", field: "amount", records: 2 },
        { creator: "0xaa", schema: "ns.bid", field: "arkiv.schema", records: 2 },
        { creator: "0xaa", schema: "ns.bid", field: "reason", records: 1 },
      ]);
    } finally {
      db.close();
    }
  });
});

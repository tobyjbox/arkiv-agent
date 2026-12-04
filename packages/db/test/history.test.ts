import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { historyFromCursor, historyStatus } from "../src/history.ts";
import { activeNetwork, databasePath, setDefaultNetwork, withNetwork } from "../src/path.ts";

const MIGRATIONS = join(import.meta.dirname, "../prisma/migrations");
const migrated = (path: string, upTo = "~") => {
  const db = new Database(path);
  for (const dir of readdirSync(MIGRATIONS).filter((d) => !d.endsWith(".toml") && d <= upTo).sort()) db.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
  return db;
};
const cursor = (db: Database.Database, indexed: number, head: number) =>
  db.prepare(`INSERT INTO "SyncState" (id, chainId, genesisHash, indexedBlock, chainHead, syncedAtMs) VALUES (1, 1, '0x', ?, ?, 5)`).run(indexed, head);

describe("databasePath per network (T04)", () => {
  afterEach(() => setDefaultNetwork("tiramisu"));

  it("keeps Tiramisu on DATABASE_URL and gives Rabdi its own file", () => {
    expect(databasePath("tiramisu")).toMatch(/arkiv-agent\.db$|DATABASE_URL/);
    process.env.DATABASE_URL_RABDI = "file:/tmp/x-rabdi.db";
    expect(databasePath("rabdi")).toBe("/tmp/x-rabdi.db");
    delete process.env.DATABASE_URL_RABDI;
    expect(databasePath("rabdi")).not.toBe(databasePath("tiramisu"));
  });

  it("reads the scoped network, then the process default, then Tiramisu", () => {
    expect(activeNetwork()).toBe("tiramisu");
    setDefaultNetwork("rabdi");
    expect(activeNetwork()).toBe("rabdi");
    expect(withNetwork("tiramisu", () => activeNetwork())).toBe("tiramisu");
  });
});

describe("historyStatus (A09 contract)", () => {
  it("maps the cursor to complete, loading or not-built", () => {
    expect(historyFromCursor(null)).toEqual({ state: "not-built" });
    expect(historyFromCursor({ indexedBlock: 812_400n, chainHead: 1_508_000n, historyCompleteAtMs: null })).toEqual({ state: "loading", percent: 53, oldestBlock: 0n });
    expect(historyFromCursor({ indexedBlock: 1_507_999n, chainHead: 1_508_000n, historyCompleteAtMs: null })).toMatchObject({ percent: 99 });
    expect(historyFromCursor({ indexedBlock: 5n, chainHead: 9n, historyCompleteAtMs: 1n })).toEqual({ state: "complete" });
  });

  it("reads a network's index without creating it", () => {
    const dir = mkdtempSync(join(tmpdir(), "arkiv-agent-history-"));
    process.env.DATABASE_URL_RABDI = `file:${join(dir, "rabdi.db")}`;
    expect(historyStatus("rabdi")).toEqual({ state: "not-built" });
    const db = migrated(join(dir, "rabdi.db"));
    cursor(db, 50, 100);
    db.close();
    expect(historyStatus("rabdi")).toEqual({ state: "loading", percent: 50, oldestBlock: 0n });
    delete process.env.DATABASE_URL_RABDI;
  });

  it("marks an index built before networks complete, migrated or not", () => {
    const dir = mkdtempSync(join(tmpdir(), "arkiv-agent-history-"));
    const db = migrated(join(dir, "old.db"), "20261204180000_attribute_indexed");
    cursor(db, 90, 100);
    process.env.DATABASE_URL_RABDI = `file:${join(dir, "old.db")}`;
    expect(historyStatus("rabdi")).toEqual({ state: "complete" });
    db.exec(readFileSync(join(MIGRATIONS, "20261204190000_history_complete/migration.sql"), "utf8"));
    db.close();
    expect(historyFromCursor(new Database(join(dir, "old.db")).prepare(`SELECT indexedBlock, chainHead, historyCompleteAtMs FROM "SyncState"`).safeIntegers().get() as never)).toEqual({ state: "complete" });
    delete process.env.DATABASE_URL_RABDI;
  });
});

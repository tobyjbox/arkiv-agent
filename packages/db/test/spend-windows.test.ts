import { expect, it } from "vitest";
import { createsByWallet, createsByWalletInWindows } from "../src/entities.ts";
import { updatesByWallet, updatesByWalletInWindows } from "../src/patches.ts";
import { openSqlite } from "../src/sqlite.ts";

it("matches individual spend windows at their inclusive boundaries, with creator and owner attribution", () => {
  const db = openSqlite(":memory:");
  try {
    db.exec(`
      CREATE TABLE "Entity" (key TEXT PRIMARY KEY, creator TEXT, owner TEXT, createdAtBlock INTEGER, payloadBytes INTEGER);
      CREATE TABLE "Patch" (entityKey TEXT, block INTEGER);
      INSERT INTO "Entity" VALUES
        ('a', 'ALICE', 'BOB', 10, 8),
        ('b', 'alice', 'alice', 20, NULL),
        ('c', 'BOB', 'BOB', 30, 5),
        ('d', 'Carol', 'carol', 40, NULL);
      INSERT INTO "Patch" VALUES ('a', 10), ('a', 25), ('b', 20), ('c', 30), ('missing', 40);
    `);

    const windows = [30, 20, 100, 10, 20, 0, -100];
    const creates = createsByWalletInWindows(windows, db);
    const updates = updatesByWalletInWindows(windows, db);
    expect(creates).toEqual(windows.map((block) => createsByWallet(block, db)));
    expect(updates).toEqual(windows.map((block) => updatesByWallet(block, db)));
    expect(creates[1]).toEqual([{ w: "alice", n: 1, bytes: 0 }, { w: "bob", n: 1, bytes: 5 }, { w: "carol", n: 1, bytes: 0 }]);
    expect(updates[1]).toEqual([{ w: "alice", n: 1 }, { w: "bob", n: 2 }]);
    expect(createsByWalletInWindows([], db)).toEqual([]);
    expect(updatesByWalletInWindows([], db)).toEqual([]);
  } finally {
    db.close();
  }
});

import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openSqlite, type Sqlite, withNetwork } from "@arkiv-agent/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { catalogueBuilder, HISTORY_BLOCKS, type Loaded } from "../src/load.ts";

// T08 (A42): an incremental refresh must give exactly what a full build gives, whatever changed.

const MIGRATIONS = join(import.meta.dirname, "../../db/prisma/migrations");
const path = join(mkdtempSync(join(tmpdir(), "catalogue-incremental-")), "rabdi.db");
let db: Sqlite;
let n = 0;
const head = 1_000_000;

const setHead = (indexed: number) =>
  db.prepare(`INSERT INTO "SyncState" (id, chainId, genesisHash, indexedBlock, chainHead, syncedAtMs) VALUES (1, 1, '0x', ?, ?, 5)
    ON CONFLICT(id) DO UPDATE SET indexedBlock = excluded.indexedBlock, chainHead = excluded.chainHead`).run(indexed, indexed);

/** A decoded entity with these attributes (all strings), created at `block`. */
function entity(attrs: Record<string, string>, { owner = "0xa", block = head - 100, decoded = true, expiresAt = head + 50_000 } = {}) {
  const key = `0x${(++n).toString(16).padStart(64, "0")}`;
  const sig = Object.keys(attrs).sort().map((k) => `${k}:str`).join(",");
  db.prepare(`INSERT INTO "Entity" (key, owner, creator, createdAtBlock, createdTx, createdOp, updatedAtBlock, expiresAt, status, creationFlags, contentType, payloadBytes, schemaSig, decodedBlock)
    VALUES (?, ?, ?, ?, '0x', 0, ?, ?, 'live', 0, 'application/json', 10, ?, ?)`).run(key, owner, owner, block, block, expiresAt, decoded ? sig : null, decoded ? block : null);
  if (decoded) setAttrs(key, attrs);
  return key;
}

function setAttrs(key: string, attrs: Record<string, string>) {
  db.prepare(`DELETE FROM "Attribute" WHERE entityKey = ?`).run(key);
  for (const [name, value] of Object.entries(attrs)) db.prepare(`INSERT INTO "Attribute" (entityKey, name, type, value, indexed) VALUES (?, ?, 'str', ?, 1)`).run(key, name, value);
}

/** As the decoder writes: new attributes, a new schema and a later decode block. */
function decode(key: string, attrs: Record<string, string>, block: number) {
  setAttrs(key, attrs);
  const sig = Object.keys(attrs).sort().map((k) => `${k}:str`).join(",");
  db.prepare(`UPDATE "Entity" SET schemaSig = ?, decodedBlock = ? WHERE key = ?`).run(sig, block, key);
}

/** What a page sees: everything but the wall-clock-only fields. */
const view = (c: Loaded) => ({ ...c, summary: { ...c.summary, syncedAt: null } });

describe("catalogue incremental refresh equals a full build (T08)", () => {
  const prev = process.env.CATALOGUE_INCREMENTAL;
  const prevUrl = process.env.DATABASE_URL_RABDI;
  let builder: ReturnType<typeof catalogueBuilder>;
  const rabdi = <T,>(f: () => T) => withNetwork("rabdi", f);
  const expectSame = () => rabdi(() => {
    const refreshed = builder.refresh();
    expect(refreshed).not.toBeNull();
    expect(view(refreshed!)).toEqual(view(catalogueBuilder().full()));
    return refreshed!;
  });
  const keys: Record<string, string> = {};

  beforeAll(() => {
    delete process.env.CATALOGUE_INCREMENTAL; // on by default (T14)
    process.env.DATABASE_URL_RABDI = `file:${path}`;
    db = openSqlite(path);
    for (const dir of readdirSync(MIGRATIONS).filter((d) => !d.endsWith(".toml")).sort()) db.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
    setHead(head);
    for (let i = 0; i < 4; i++) keys[`alpha${i}`] = entity({ project: "alpha", kind: "note", title: `note ${i}` });
    for (let i = 0; i < 4; i++) keys[`beta${i}`] = entity({ project: "beta", kind: "score", value: `${i}` }, { owner: "0xb" });
    // Two shape-named datasets in one project: each reads back by attributes the other has or lacks.
    for (let i = 0; i < 3; i++) entity({ project: "shapes", title: `t${i}` }, { owner: "0xf" });
    for (let i = 0; i < 3; i++) entity({ project: "shapes", body: `b${i}` }, { owner: "0xf" });
    keys.old = entity({ project: "beta", kind: "score", value: "old" }, { owner: "0xb", block: head - HISTORY_BLOCKS + 10, expiresAt: head - 5 });
    db.prepare(`UPDATE "Entity" SET status = 'expired' WHERE key = ?`).run(keys.old);
    keys.late = entity({ project: "alpha", kind: "note", title: "late" }, { decoded: false, block: head - 50_000 });
    builder = catalogueBuilder();
    rabdi(() => builder.full());
  });

  afterAll(() => {
    db.close();
    if (prev === undefined) delete process.env.CATALOGUE_INCREMENTAL; else process.env.CATALOGUE_INCREMENTAL = prev;
    if (prevUrl === undefined) delete process.env.DATABASE_URL_RABDI; else process.env.DATABASE_URL_RABDI = prevUrl;
  });

  it("with nothing changed", () => expectSame());

  it("is off with CATALOGUE_INCREMENTAL=0: every build is full", () => {
    process.env.CATALOGUE_INCREMENTAL = "0";
    try {
      const off = catalogueBuilder();
      rabdi(() => off.full());
      expect(off.refresh()).toBeNull();
    } finally {
      delete process.env.CATALOGUE_INCREMENTAL;
    }
  });

  it("after a transfer", () => {
    db.prepare(`UPDATE "Entity" SET owner = '0xc', updatedAtBlock = ? WHERE key = ?`).run(head - 10, keys.alpha0);
    const refreshed = expectSame();
    const transferred = [...refreshed.membersById.values()].flat().find((member) => member.key === keys.alpha0);
    expect(transferred).toMatchObject({ creator: "0xa", owner: "0xc" });
  });

  it("after an expiration and a deletion", () => {
    db.prepare(`UPDATE "Entity" SET status = 'expired' WHERE key = ?`).run(keys.beta1);
    db.prepare(`UPDATE "Entity" SET status = 'deleted', updatedAtBlock = ?, deletedAtBlock = ? WHERE key = ?`).run(head - 5, head - 5, keys.alpha1);
    expectSame();
  });

  it("after a schema change (a patch, re-decoded)", () => {
    decode(keys.beta2!, { project: "beta", kind: "score", value: "2", note: "extra" }, head - 3);
    expectSame();
  });

  it("when a new shape in a project changes how its other datasets read back", () => {
    const before = rabdi(() => catalogueBuilder().full());
    for (let i = 0; i < 3; i++) entity({ project: "shapes", title: `x${i}`, extra: `${i}` }, { owner: "0xf", block: head - 2 });
    const after = rabdi(() => catalogueBuilder().full());
    const shapes = (c: Loaded) => new Map(c.datasets.filter((d) => d.project.label === "shapes").map((d) => [d.id, JSON.stringify([d.shape, d.unqueryable])]));
    const [was, now] = [shapes(before), shapes(after)];
    // The premise: a dataset that was there before now reads back differently, so a stale read-back shows.
    expect([...was].some(([id, shape]) => now.has(id) && now.get(id) !== shape)).toBe(true);
    expectSame();
  });

  it("after creates, including into a new project", () => {
    entity({ project: "gamma", kind: "event", at: "1" }, { owner: "0xd", block: head - 2 });
    entity({ project: "alpha", kind: "note", title: "new" }, { block: head - 2 });
    expectSame();
  });

  it("after a late decode of an old record, which the change feed never announces", () => {
    decode(keys.late!, { project: "alpha", kind: "note", title: "late" }, head - 50_000);
    expectSame();
  });

  it("when the rolling windows move: a record leaves the history window and hourly writes shift", () => {
    setHead(head + 1_000);
    expectSame();
  });

  it("across a catch-up span with many changes and no change feed at all", () => {
    for (let i = 0; i < 20; i++) entity({ project: "delta", kind: "tick", i: `${i}` }, { owner: "0xe", block: head + 1_100 });
    db.prepare(`UPDATE "Entity" SET expiresAt = ?, updatedAtBlock = ? WHERE key = ?`).run(head + 90_000, head + 1_100, keys.alpha2);
    setHead(head + 40_000);
    expect(db.prepare(`SELECT COUNT(*) AS c FROM "Change"`).get()).toEqual({ c: 0 });
    expectSame();
  });
});

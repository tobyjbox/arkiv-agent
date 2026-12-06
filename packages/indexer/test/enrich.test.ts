import type { Hex } from "viem";
import { describe, expect, it } from "vitest";
import { toEvents } from "../src/chain.ts";
import { createDecodeMetrics } from "../src/decode-metrics.ts";
import { createEnricher } from "../src/enrich.ts";
import { createIndexStore, LATE_DECODE_ROWS_MAX, parseSummary, type SyncRow } from "@arkiv-agent/db";
import { executeInput, fixture, str, tempDb, u64, unset } from "./helpers.ts";

const state: SyncRow = { chainId: 1, genesisHash: "0x00", indexedBlock: 0n, chainHead: 0n, syncedAtMs: 0n };
const KEY = `0x${"ab".repeat(32)}` as Hex;
const OWNER = "0x1111111111111111111111111111111111111111" as Hex;
const [T1, T2, T3] = [1, 2, 3].map((n) => `0x${String(n).repeat(64)}` as Hex);

describe("enricher", () => {
  it("replays a create and its patches, honouring tombstones and system cells", async () => {
    const { db } = tempDb();
    const inputs: Record<Hex, Hex> = {
      [T1!]: executeInput([{ create: [str("$contentType", "application/json"), str("$payload", '{"a":1}'), str("kind", "note"), u64("v", 1n)] }]),
      [T2!]: executeInput([{ other: 3 }, { patch: KEY, cells: [u64("v", 2n), unset("kind")] }]),
    };
    createIndexStore(db).applySpan([
      { kind: "created", block: 10n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 1_000n, flags: 0 },
      { kind: "patched", block: 20n, logIndex: 1, tx: T2!, op: 1, key: KEY, owner: OWNER },
    ], 30n, 0n, state);
    let time = 0;
    const fetched: Hex[] = [];
    const metrics = createDecodeMetrics(() => time);
    const enricher = createEnricher(db, async (tx) => {
      fetched.push(tx);
      time += 100;
      return inputs[tx]!;
    }, { cachedInput: (tx) => tx === T1 ? inputs[tx] : undefined, metrics });
    expect(await enricher.run(0n, 10, 0n)).toEqual({ written: 1, failed: 0, txs: 2 });
    expect(fetched).toEqual([T2]);
    expect(metrics.takeWindow()).toMatchObject({ written: 1, reused: 1, rpcReads: 1, rpcWaitMs: 100, averageRpcMs: 100 });
    expect(db.prepare(`SELECT name, type, value FROM "Attribute"`).all()).toEqual([{ name: "v", type: "u64", value: "2" }]);
    expect(db.prepare(`SELECT contentType, payloadBytes, payloadPreview, schemaSig, decodedBlock FROM "Entity"`).safeIntegers().get())
      .toEqual({ contentType: "application/json", payloadBytes: 7n, payloadPreview: '{"a":1}', schemaSig: "v:u64", decodedBlock: 20n });
    expect(enricher.pendingCount(0n)).toBe(0);
    expect(db.prepare(`SELECT kind FROM "Change" WHERE kind = 'decoded'`).pluck().all()).toEqual(["decoded"]);
  });

  it("marks an operation that is not a create as undecodable instead of retrying it", async () => {
    const { db } = tempDb();
    createIndexStore(db).applySpan([{ kind: "created", block: 10n, logIndex: 0, tx: T3!, op: 0, key: KEY, owner: OWNER, expiresAt: 1_000n, flags: 0 }], 30n, 0n, state);
    const metrics = createDecodeMetrics();
    const enricher = createEnricher(db, async () => executeInput([{ other: 5 }]), { metrics });
    expect(await enricher.run(0n, 10, 0n)).toMatchObject({ written: 0, failed: 1 });
    expect(enricher.pendingCount(0n)).toBe(0);
    expect(metrics.takeWindow()).toMatchObject({ written: 0, recordsPerMinute: 0, undecodable: 1 });
  });

  it("does not write a timed-out batch when its RPC finishes later", async () => {
    const { db } = tempDb();
    createIndexStore(db).applySpan([{ kind: "created", block: 10n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 1_000n, flags: 0 }], 30n, 0n, state);
    const input = Promise.withResolvers<Hex>();
    const enricher = createEnricher(db, () => input.promise);
    const controller = new AbortController();
    const batch = enricher.run(0n, 10, 0n, controller.signal);
    controller.abort(new Error("batch timed out"));
    input.resolve(executeInput([{ create: [str("v", "value")] }]));
    await expect(batch).rejects.toThrow("batch timed out");
    expect(enricher.pendingCount(0n)).toBe(1);
  });

  it("decodes every recorded load-generator create into a dataset signature", async () => {
    const f = fixture();
    const { db } = tempDb();
    createIndexStore(db).applySpan(toEvents(f.logs), f.toBlock, 0n, state);
    const enricher = createEnricher(db, async (tx) => f.inputs[tx]!);
    const { written, failed } = await enricher.run(0n, 1_000, 0n);
    expect(failed).toBe(0);
    expect(written).toBe(toEvents(f.logs).filter((e) => e.kind === "created").length);
    const sigs = db.prepare(`SELECT schemaSig FROM "Entity"`).pluck().all() as string[];
    expect(sigs.every((s) => s.includes("project:str"))).toBe(true);
  });

  it("samples a high-volume owner's live entities 1 in 16 by key, and skips its history", async () => {
    const { db } = tempDb();
    const keys = Array.from({ length: 32 }, (_, i) => `0x${i.toString(16).padStart(64, "0")}` as Hex);
    createIndexStore(db).applySpan(keys.map((key, i) => (
      { kind: "created" as const, block: 10n, logIndex: i, tx: T1!, op: i, key, owner: OWNER, expiresAt: i < 16 ? 1_000n : 20n, flags: 0 }
    )), 30n, 0n, state);
    const enricher = createEnricher(db, async () => "0x", { busyCreates: 10 });
    expect(enricher.pendingCount(0n)).toBe(1); // live keys 0x…00-0x…0f: only 0x…00 ends in 0
    expect(createEnricher(db, async () => "0x").pendingCount(0n)).toBe(32);
  });

  it("reads a heavily patched entity's current state instead of replaying every patch", async () => {
    const { db } = tempDb();
    const patches = Array.from({ length: 30 }, (_, i) => (
      { kind: "patched" as const, block: 20n + BigInt(i), logIndex: 0, tx: `0x${(i + 10).toString(16).padStart(64, "0")}` as Hex, op: 0, key: KEY, owner: OWNER }
    ));
    createIndexStore(db).applySpan([
      { kind: "created", block: 10n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 1_000n, flags: 0 }, ...patches,
    ], 60n, 0n, state);
    const fetched: Hex[] = [];
    const enricher = createEnricher(db, async (tx) => (fetched.push(tx), executeInput([{ create: [str("v", "old")] }])), {
      current: async () => ({ attrs: new Map([["v", { type: "str" as const, value: "now" }]]), contentType: null, payload: null, blobs: new Map() }),
    });
    expect(await enricher.run(0n, 10, 0n)).toMatchObject({ written: 1, txs: 1 });
    expect(fetched).toEqual([T1]);
    expect(db.prepare(`SELECT value FROM "Attribute" WHERE name = 'v'`).pluck().get()).toBe("now");
    expect(db.prepare(`SELECT decodedBlock FROM "Entity"`).safeIntegers().pluck().get()).toBe(49n);
    expect(enricher.pendingCount(0n)).toBe(0);
  });

  it("stores Rabdi's indexed flag per attribute and previews a bytes attribute as the payload", async () => {
    const { db } = tempDb();
    const flagged = (c: ReturnType<typeof str>) => ({ ...c, typeId: c.typeId | 0x80 });
    createIndexStore(db).applySpan([{ kind: "created", block: 10n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 1_000n, flags: 0 }], 30n, 0n, state);
    const input = executeInput([{ create: [flagged(str("arkiv.schema", "steps.v1")), flagged(u64("step", 4n)), str("note", "hi"), { ...str("body", "hello"), typeId: 7 }] }]);
    await createEnricher(db, async () => input, { format: "rabdi" }).run(0n, 10, 0n);
    expect(db.prepare(`SELECT name, type, value, indexed FROM "Attribute" ORDER BY name`).all()).toEqual([
      { name: "arkiv.schema", type: "str", value: "steps.v1", indexed: 1 },
      { name: "note", type: "str", value: "hi", indexed: 0 },
      { name: "step", type: "u64", value: "4", indexed: 1 },
    ]);
    expect(db.prepare(`SELECT contentType, payloadBytes, payloadPreview FROM "Entity"`).get()).toEqual({ contentType: null, payloadBytes: 5, payloadPreview: "hello" });
  });

  it("decodes a recorded Rabdi window: flagged types, unindexed attributes, bytes payloads, arkiv.schema", async () => {
    const f = fixture("rabdi");
    const { db } = tempDb();
    createIndexStore(db).applySpan(toEvents(f.logs), f.toBlock, 0n, state);
    const { written, failed } = await createEnricher(db, async (tx) => f.inputs[tx]!, { format: "rabdi" }).run(0n, 1_000, 0n);
    expect(failed).toBe(0);
    expect(written).toBe(toEvents(f.logs).filter((e) => e.kind === "created").length);
    const tags = db.prepare(`SELECT DISTINCT value FROM "Attribute" WHERE name = 'arkiv.schema' AND indexed = 1 ORDER BY value`).pluck().all();
    expect(tags).toEqual(["hydra.observation", "rabdi-health-probe"]);
    expect(db.prepare(`SELECT DISTINCT name FROM "Attribute" WHERE indexed = 0 ORDER BY name`).pluck().all()).toEqual(["app", "note"]);
    expect(db.prepare(`SELECT DISTINCT type FROM "Attribute" ORDER BY type`).pluck().all()).toEqual(["i32", "str", "u64"]);
    const observations = db.prepare(`SELECT e.contentType, e.payloadPreview FROM "Entity" e JOIN "Attribute" a ON a.entityKey = e.key
      WHERE a.name = 'arkiv.schema' AND a.value = 'hydra.observation'`).all() as { contentType: string | null; payloadPreview: string | null }[];
    expect(observations.length).toBeGreaterThan(0);
    expect(observations.every((o) => o.contentType === null && o.payloadPreview?.startsWith('{"scripts"'))).toBe(true);
  });

  it("would drop most Rabdi attributes if decoded as Tiramisu (why the format matters)", async () => {
    const f = fixture("rabdi");
    const { db } = tempDb();
    createIndexStore(db).applySpan(toEvents(f.logs), f.toBlock, 0n, state);
    await createEnricher(db, async (tx) => f.inputs[tx]!).run(0n, 1_000, 0n);
    expect(db.prepare(`SELECT DISTINCT name FROM "Attribute" ORDER BY name`).pluck().all()).toEqual(["app", "note"]);
  });

  it("announces a record last written before the feed window as a late decode, at the block it is decoded (T15)", async () => {
    const { db } = tempDb();
    createIndexStore(db).applySpan([{ kind: "created", block: 10n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 9_000n, flags: 0 }], 30n, 0n, state);
    const enricher = createEnricher(db, async () => executeInput([{ create: [str("kind", "note")] }]));
    // Indexed at 1,900: the window floor is 100, and block 10 is older.
    expect(await enricher.run(0n, 10, 100n)).toMatchObject({ written: 1 });
    const rows = () => db.prepare(`SELECT block, kind, entityKey FROM "Change" WHERE kind LIKE 'decoded%'`).safeIntegers().all();
    expect(rows()).toEqual([{ block: 1_900n, kind: "decoded-late", entityKey: KEY }]);
  });

  it("announces a fresh decode at its block, once, and never as late", async () => {
    const { db } = tempDb();
    createIndexStore(db).applySpan([{ kind: "created", block: 150n, logIndex: 0, tx: T1!, op: 0, key: KEY, owner: OWNER, expiresAt: 9_000n, flags: 0 }], 160n, 0n, state);
    await createEnricher(db, async () => executeInput([{ create: [str("kind", "note")] }])).run(0n, 10, 100n);
    expect(db.prepare(`SELECT block, kind FROM "Change" WHERE kind LIKE 'decoded%'`).safeIntegers().all()).toEqual([{ block: 150n, kind: "decoded" }]);
  });

  it("announces a large late batch (a backlog) as one row, not a row per record", async () => {
    const { db } = tempDb();
    const n = LATE_DECODE_ROWS_MAX + 10;
    const keys = Array.from({ length: n }, (_, i) => `0x${(i + 1).toString(16).padStart(64, "0")}` as Hex);
    createIndexStore(db).applySpan(keys.map((key, i) => (
      { kind: "created" as const, block: 10n, logIndex: i, tx: T1!, op: i, key, owner: OWNER, expiresAt: 9_000n, flags: 0 }
    )), 30n, 0n, state);
    const input = executeInput(keys.map(() => ({ create: [str("kind", "note")] })));
    expect(await createEnricher(db, async () => input).run(0n, 1_000, 100n)).toMatchObject({ written: n });
    const rows = db.prepare(`SELECT block, kind, entityKey FROM "Change" WHERE kind LIKE 'decoded%'`).safeIntegers().all() as { block: bigint; kind: string; entityKey: string }[];
    expect(rows.map((r) => [r.block, r.kind])).toEqual([[1_900n, "decoded-late-batch"]]);
    expect(parseSummary(rows[0]!.kind, rows[0]!.entityKey)).toEqual({ count: n });
  });
});

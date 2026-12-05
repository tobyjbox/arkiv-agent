import { type Sqlite, writeAggregates } from "@arkiv-agent/db";
import { describe, expect, it } from "vitest";
import { LEDGER_KEY, type NameLedger, nextLedger, PREVIOUS_MS, previousForLabel, readLedger, withPreviousNames } from "../src/previous-names.ts";
import { isCaughtUp } from "../src/track-names.ts";
import type { Attribution, InferredName } from "../src/types.ts";

const W = "0x532c4f00000000000000000000000000000b0470";
const T0 = Date.UTC(2026, 11, 5);
const inferred = (name = "Lookout", confidence = 0.85): InferredName =>
  ({ name, token: name.toLowerCase(), from: "dataset-prefix", confidence, examples: [], agree: 2, of: 2, sharedWith: 0 });
const base = { labelAttr: null, isPrefix: false, confidence: 0.6, conflictWallets: null };
const creator = (id: string, i?: InferredName): { id: string; project: Attribution } =>
  ({ id, project: { ...base, label: W, method: "creator", ...(i ? { inferred: i } : {}) } });
const labelled = (id: string, label = "lookout"): { id: string; project: Attribution } =>
  ({ id, project: { ...base, label, method: "label", labelAttr: "project" } });
const owners = new Map([["l1", [{ owner: W.toUpperCase() }]]]);

/** A stand-in for the index's Aggregate table: enough of better-sqlite3 for readAggregate/writeAggregates. */
function fakeDb(): Sqlite {
  const rows = new Map<string, { value: string; indexedBlock: number; computedAtMs: number }>();
  return {
    prepare: (sql: string) => ({
      get: (key: string) => rows.get(key),
      run: (key: string, value: string, indexedBlock: number, computedAtMs: number) => { if (/INSERT/.test(sql)) rows.set(key, { value, indexedBlock, computedAtMs }); },
    }),
    transaction: (fn: () => void) => fn,
  } as unknown as Sqlite;
}

/** Inferred at T0, labelled one sync later. */
function labelledLedger(): NameLedger {
  const seen = nextLedger({}, [creator("c1", inferred())], new Map(), T0)!;
  return nextLedger(seen, [labelled("l1")], owners, T0 + 30_000)!;
}

describe("previously shown as (T37)", () => {
  it("records a displayed inferred name, and writes nothing when nothing changed", () => {
    const seen = nextLedger({}, [creator("c1", inferred())], new Map(), T0);
    expect(seen).toEqual({ [W]: { name: "Lookout" } });
    expect(nextLedger(seen!, [creator("c1", inferred())], new Map(), T0 + 30_000)).toBeNull();
  });

  it("never records a name below the display threshold", () => {
    expect(nextLedger({}, [creator("c1", inferred("Lookout", 0.4))], new Map(), T0)).toBeNull();
  });

  it("shows the line when a real label replaces the name, within 7 days", () => {
    const ledger = labelledLedger();
    expect(ledger[W]).toEqual({ name: "Lookout", label: "lookout", labelledAt: T0 + 30_000 });
    const [d] = withPreviousNames([labelled("l1")], ledger, T0 + 86_400_000);
    expect(d!.project.previousInferred).toEqual({ name: "Lookout", until: T0 + 30_000 + PREVIOUS_MS });
  });

  it("stops after 7 days, and the entry is then dropped", () => {
    const ledger = labelledLedger();
    const after = T0 + 30_000 + PREVIOUS_MS;
    expect(previousForLabel(ledger, "lookout", after)).toBeNull();
    expect(nextLedger(ledger, [labelled("l1")], owners, after)).toEqual({});
  });

  it("shows nothing for a project that was always labelled, or a wallet whose records just expired", () => {
    expect(nextLedger({}, [labelled("l1")], owners, T0)).toBeNull();
    expect(withPreviousNames([labelled("l1")], {}, T0)[0]!.project.previousInferred).toBeUndefined();
    const seen = nextLedger({}, [creator("c1", inferred())], new Map(), T0)!;
    expect(nextLedger(seen, [], new Map(), T0 + 30_000)).toEqual({});
  });

  it("keeps the ledger across a restart (stored in the index's Aggregate table)", () => {
    const db = fakeDb();
    writeAggregates([[LEDGER_KEY, labelledLedger()]], 1, db);
    expect(previousForLabel(readLedger(db), "lookout", T0 + 60_000)).toEqual({ name: "Lookout", until: T0 + 30_000 + PREVIOUS_MS });
  });
});

describe("isCaughtUp (rebuilds don't invent lines)", () => {
  it("compares names only on a complete, caught-up index", () => {
    expect(isCaughtUp({ indexedBlock: 1_000, chainHead: 1_100 }, { state: "complete" })).toBe(true);
    expect(isCaughtUp({ indexedBlock: 1_000, chainHead: 1_100 }, { state: "loading" })).toBe(false);
    expect(isCaughtUp({ indexedBlock: 1_000, chainHead: 5_000 }, { state: "complete" })).toBe(false);
    expect(isCaughtUp(null, { state: "not-built" })).toBe(false);
  });
});

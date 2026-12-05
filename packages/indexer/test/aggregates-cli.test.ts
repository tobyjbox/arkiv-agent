import { setDefaultNetwork } from "@arkiv-agent/db";
import { afterEach, describe, expect, it } from "vitest";
import { aggregatesCommand } from "../src/aggregates.ts";
import { tempDb } from "./helpers.ts";

const ENV = ["DATABASE_URL", "DATABASE_URL_RABDI"] as const;
const saved = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));

/** A migrated index whose cursor stands at `block`. */
function indexAt(block: number) {
  const { db, path } = tempDb();
  db.prepare(`INSERT INTO "SyncState" (id, chainId, genesisHash, indexedBlock, chainHead, syncedAtMs) VALUES (1, 1, '0x0', ?, ?, 0)`).run(block, block);
  return { db, url: `file:${path}` };
}

afterEach(() => {
  for (const k of ENV) saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]);
  setDefaultNetwork("tiramisu");
});

describe("pnpm aggregates --network (T06 Q1)", () => {
  it("stores into the chosen network's index, from that index's cursor", () => {
    const tiramisu = indexAt(900);
    const rabdi = indexAt(500);
    process.env.DATABASE_URL = tiramisu.url;
    process.env.DATABASE_URL_RABDI = rabdi.url;
    expect(aggregatesCommand(["node", "aggregates-cli.ts", "--network", "rabdi"])).toMatch(/^stored the rabdi .* for block 500 in /);
    const count = (db: typeof rabdi.db) => (db.prepare(`SELECT COUNT(*) AS n FROM "Aggregate"`).get() as { n: number }).n;
    expect(count(rabdi.db)).toBeGreaterThan(0);
    expect(count(tiramisu.db)).toBe(0);
  });

  it("rejects an unknown network", () => {
    expect(() => aggregatesCommand(["node", "aggregates-cli.ts", "--network", "mainnet"])).toThrow(/--network must be one of/);
  });
});

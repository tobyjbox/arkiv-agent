import { NETWORKS } from "@arkiv-agent/core";
import { createIndexStore, type SyncRow } from "@arkiv-agent/db";
import { describe, expect, it } from "vitest";
import { decodeOps } from "../src/calldata.ts";
import { toEvents } from "../src/chain.ts";
import { createEnricher } from "../src/enrich.ts";
import { fixture, tempDb } from "./helpers.ts";

// A recorded Sorbet window (`pnpm --filter @arkiv-agent/indexer fixtures:record-sorbet`): the load
// generator's creates, the only events Sorbet has (docs/sorbet-spike.md).
const f = fixture("sorbet");
const state: SyncRow = { chainId: NETWORKS.sorbet.chainId, genesisHash: "0x00", indexedBlock: 0n, chainHead: 0n, syncedAtMs: 0n };

describe("recorded Sorbet window", () => {
  it("is Sorbet's chain, read through the getLogs path", () => {
    expect(f.chainId).toBe(NETWORKS.sorbet.chainId);
    expect(NETWORKS.sorbet.history).toBe("logs");
    expect(toEvents(f.logs).length).toBe(f.logs.length);
  });

  it("decodes every transaction as a create, one per EntityCreated log", () => {
    const created = toEvents(f.logs).filter((e) => e.kind === "created");
    expect(created.length).toBeGreaterThan(0);
    for (const e of created) expect(decodeOps(f.inputs[e.tx]!)[e.op]?.kind).toBe("create");
  });

  it("enriches every create with the network's attribute format (Tiramisu's: payload and content type as system cells)", async () => {
    const { db } = tempDb();
    createIndexStore(db).applySpan(toEvents(f.logs), f.toBlock, 0n, state);
    const enricher = createEnricher(db, async (tx) => f.inputs[tx]!, { format: NETWORKS.sorbet.attrFormat });
    const { written, failed } = await enricher.run(0n, 1_000, 0n);
    expect(failed).toBe(0);
    expect(written).toBe(toEvents(f.logs).filter((e) => e.kind === "created").length);
    const names = db.prepare(`SELECT DISTINCT name FROM "Attribute"`).pluck().all() as string[];
    // The Tiramisu format keeps `$payload`/`$contentType` out of the attributes (the Rabdi format would not).
    expect(names.some((n) => n.startsWith("$"))).toBe(false);
    expect(names.length).toBeGreaterThan(0);
  });
});

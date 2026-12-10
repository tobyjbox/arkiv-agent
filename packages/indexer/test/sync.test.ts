import { NETWORKS } from "@arkiv-agent/core";
import { createIndexStore, historyFromCursor } from "@arkiv-agent/db";
import type { Hex } from "viem";
import { describe, expect, it } from "vitest";
import type { EntityEvent } from "../src/chain.ts";
import type { ChainReader } from "../src/reader.ts";
import { CONFIRMATIONS, openChain, syncEvents } from "../src/sync.ts";
import { tempDb } from "./helpers.ts";

const KEY = `0x${"cd".repeat(32)}` as Hex;
const OWNER = "0x2222222222222222222222222222222222222222" as Hex;

function fakeReader(head: bigint, events: EntityEvent[], over: Partial<ChainReader> = {}) {
  const spans: [bigint, bigint][] = [];
  const reader: ChainReader = {
    network: NETWORKS.rabdi, span: 100n, lookahead: 1, head: async () => head,
    identity: async () => ({ chainId: NETWORKS.rabdi.chainId, genesisHash: "0xabc" }),
    readSpan: async (from, to) => {
      spans.push([from, to]);
      return { events: events.filter((e) => e.block >= from && e.block <= to) };
    },
    ...over,
  };
  return { reader, spans };
}

describe("openChain per network", () => {
  it("refuses an endpoint serving another chain", async () => {
    const { reader } = fakeReader(10n, [], { identity: async () => ({ chainId: 1, genesisHash: "0xabc" }) });
    await expect(openChain(reader, createIndexStore(tempDb().db))).rejects.toThrow(/serves chain 1, not Rabdi/);
  });

  it("warns, without refusing, when the node build isn't the probed one", async () => {
    const warnings: string[] = [];
    const probed = fakeReader(10n, [], { identity: async () => ({ chainId: NETWORKS.rabdi.chainId, genesisHash: "0xabc", clientVersion: `${NETWORKS.rabdi.probedClient}/x86_64` }) });
    await openChain(probed.reader, createIndexStore(tempDb().db), (m) => warnings.push(m));
    expect(warnings).toEqual([]);
    const other = fakeReader(10n, [], { identity: async () => ({ chainId: NETWORKS.rabdi.chainId, genesisHash: "0xabc", clientVersion: "reth/v9.9.9-0000000" }) });
    await expect(openChain(other.reader, createIndexStore(tempDb().db), (m) => warnings.push(m))).resolves.toMatchObject({ chainId: NETWORKS.rabdi.chainId });
    expect(warnings).toEqual([expect.stringMatching(/^Rabdi runs reth\/v9\.9\.9-0000000; .* checked on reth\/v2\.7\.0-a91d851/)]);
  });

  it("refuses an index whose block 0 differs", async () => {
    const store = createIndexStore(tempDb().db);
    await openChain(fakeReader(10n, []).reader, store);
    const { reader } = fakeReader(10n, [], { identity: async () => ({ chainId: NETWORKS.rabdi.chainId, genesisHash: "0xdef" }) });
    await expect(openChain(reader, store)).rejects.toThrow(/belongs to another chain/);
  });
});

describe("syncEvents", () => {
  it("walks spans to the confirmed head, then marks the history complete", async () => {
    const { db } = tempDb();
    const store = createIndexStore(db);
    const created: EntityEvent = { kind: "created", block: 150n, logIndex: 0, tx: `0x${"1".repeat(64)}`, op: 0, key: KEY, owner: OWNER, expiresAt: 10_000n, flags: 0 };
    const { reader, spans } = fakeReader(252n, [created]);
    const state = await openChain(reader, store);
    expect(historyFromCursor(store.readState())).toEqual({ state: "loading", percent: 0, oldestBlock: 0n });
    const r = await syncEvents(reader, store, state);
    expect(spans).toEqual([[1n, 100n], [101n, 200n], [201n, 250n]]);
    expect(r).toMatchObject({ to: 252n - CONFIRMATIONS, events: 1 });
    expect(store.readState()).toMatchObject({ indexedBlock: 250n, chainHead: 252n });
    expect(historyFromCursor(store.readState())).toEqual({ state: "complete" });
    expect(db.prepare(`SELECT status FROM "Entity" WHERE key = ?`).pluck().get(KEY)).toBe("live");
  });

  it("leaves the history loading when a span fails midway, and resumes from the cursor", async () => {
    const store = createIndexStore(tempDb().db);
    let isDown = true;
    const { reader, spans } = fakeReader(252n, [], {});
    const flaky: ChainReader = { ...reader, readSpan: async (from, to, head) => {
      if (from > 100n && isDown) throw new Error("node down");
      return reader.readSpan(from, to, head);
    } };
    const state = await openChain(flaky, store);
    await expect(syncEvents(flaky, store, state)).rejects.toThrow("node down");
    expect(historyFromCursor(store.readState())).toMatchObject({ state: "loading" });
    isDown = false;
    await syncEvents(flaky, store, store.readState()!);
    expect(spans.at(-1)).toEqual([201n, 250n]);
    expect(historyFromCursor(store.readState())).toEqual({ state: "complete" });
  });
});

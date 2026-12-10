import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS, NETWORKS } from "@arkiv-agent/core";
import { createIndexStore } from "@arkiv-agent/db";
import { encodeAbiParameters, encodeEventTopics, encodeFunctionData, type Hex, type Log } from "viem";
import { describe, expect, it } from "vitest";
import { EXECUTE_ABI } from "../src/abi.ts";
import { createCalldataCache } from "../src/calldata-cache.ts";
import { toEvents } from "../src/chain.ts";
import { createEnricher } from "../src/enrich.ts";
import { createLanes } from "../src/lanes.ts";
import { isHistoryGap, rabdiReader } from "../src/reader.ts";
import { syncEvents } from "../src/sync.ts";
import { type BlockReader, isHousekeeping, walkEvents } from "../src/walk.ts";
import { bloomOf, fixture, tempDb } from "./helpers.ts";

const HOUSEKEEPING = encodeFunctionData({ abi: EXECUTE_ABI, functionName: "execute", args: [[]] });
type Recorded = ReturnType<typeof fixture>["logs"][number];

/** A recorded decoded log back to its raw form, as a receipt carries it. */
function rawLog(l: Recorded): Log {
  const event = ENTITY_EVENTS_ABI.find((e) => e.type === "event" && e.name === l.eventName)!;
  const args = l.args as Record<string, unknown>;
  const data = (event.inputs as readonly { name?: string; type: string; indexed?: boolean }[]).filter((i) => !i.indexed);
  return {
    address: ARKIV_ADDRESS, blockNumber: l.blockNumber, logIndex: l.logIndex, transactionHash: l.transactionHash,
    topics: encodeEventTopics({ abi: [event], eventName: l.eventName, args } as never) as never,
    data: encodeAbiParameters(data, data.map((i) => args[i.name!]) as never),
    blockHash: "0x00", transactionIndex: 0, removed: false,
  } as Log;
}

const OTHER = "0x0000000000000000000000000000000000000001";
const hashOf = (n: bigint, kind: number) => `0x${kind.toString(16)}${n.toString(16).padStart(63, "0")}` as Hex;

/**
 * The recorded Rabdi window served as blocks and receipts: each block is led by its housekeeping
 * transaction, then a transfer with no logs, then the recorded transactions, under the bloom of its logs.
 */
function chainFrom(f = fixture("rabdi")) {
  const receipts: Hex[] = [];
  const txBlock = new Map(f.logs.map((l) => [l.transactionHash, l.blockNumber]));
  const reader: BlockReader = {
    getBlock: async ({ blockNumber }) => ({
      logsBloom: bloomOf(f.logs.filter((l) => l.blockNumber === blockNumber).map(rawLog).flatMap((l) => [l.address, ...l.topics] as Hex[])),
      transactions: [
        { hash: hashOf(blockNumber, 0), to: ARKIV_ADDRESS, input: HOUSEKEEPING },
        { hash: hashOf(blockNumber, 1), to: OTHER, input: "0x" },
        ...Object.entries(f.inputs).filter(([h]) => txBlock.get(h as Hex) === blockNumber).map(([hash, input]) => ({ hash: hash as Hex, to: ARKIV_ADDRESS, input })),
      ],
    }),
    getTransactionReceipt: async ({ hash }) => {
      receipts.push(hash);
      return { status: "success", logs: f.logs.filter((l) => l.transactionHash === hash).map(rawLog) };
    },
  };
  return { f, reader, receipts };
}

describe("walkEvents (Rabdi block-and-receipt walk)", () => {
  it("reads the same events from blocks and receipts as getLogs would", async () => {
    const { f, reader, receipts } = chainFrom();
    const lanes = createLanes([{ name: "a", client: reader, perSecond: 100_000 }]);
    const { events, inputs } = await walkEvents(lanes, f.fromBlock, f.toBlock);
    expect(events).toEqual(toEvents(f.logs));
    const needed = new Set(events.filter((e) => e.kind === "created" || e.kind === "patched").map((e) => e.tx));
    expect(inputs).toEqual(new Map([...needed].map((tx) => [tx, f.inputs[tx]])));
    const eventBlocks = new Set(f.logs.map((l) => l.blockNumber)).size;
    expect(receipts.length).toBe(Object.keys(f.inputs).length + eventBlocks);
  });

  it("skips receipts only where the bloom rules out entity events, with the same result", async () => {
    const { f, reader, receipts } = chainFrom();
    const lanes = createLanes([{ name: "a", client: reader, perSecond: 100_000 }]);
    const skipped = await walkEvents(lanes, f.fromBlock, f.toBlock);
    const withSkip = receipts.splice(0).length;
    const full = await walkEvents(lanes, f.fromBlock, f.toBlock, { bloomSkip: false });
    expect(skipped).toEqual(full);
    const blocks = Number(f.toBlock - f.fromBlock + 1n);
    expect(receipts.length).toBe(Object.keys(f.inputs).length + blocks);
    expect(withSkip).toBeLessThan(receipts.length);
  });

  it("knows the housekeeping transaction", () => {
    expect(isHousekeeping({ hash: "0x", to: ARKIV_ADDRESS, input: HOUSEKEEPING })).toBe(true);
    expect(isHousekeeping({ hash: "0x", to: "0x0000000000000000000000000000000000000001", input: HOUSEKEEPING })).toBe(false);
    expect(isHousekeeping({ hash: "0x", to: ARKIV_ADDRESS, input: "0x1234" })).toBe(false);
  });
});

describe("rabdiReader", () => {
  const gap = Object.assign(new Error("RPC Request failed."), { cause: { message: "golemdb segment_range_of(transactions): NotImplemented" } });

  it("walks old spans, tails with getLogs, and walks a tail span the node cannot serve", async () => {
    const { f, reader } = chainFrom();
    const lanes = createLanes([{ name: "a", client: reader, perSecond: 100_000 }]);
    let getLogsCalls = 0;
    let failNext = false;
    const tail = { getLogs: async () => { getLogsCalls++; if (failNext) throw gap; return []; } };
    const r = rabdiReader(NETWORKS.rabdi, tail as never, lanes);
    expect((await r.readSpan(f.fromBlock, f.toBlock, f.toBlock + 10_000n)).events).toHaveLength(f.logs.length);
    expect(getLogsCalls).toBe(0);
    expect(await r.readSpan(f.fromBlock, f.toBlock, f.toBlock + 10n)).toEqual({ events: [] });
    expect(getLogsCalls).toBe(1);
    failNext = true;
    expect((await r.readSpan(f.fromBlock, f.toBlock, f.toBlock + 10n)).inputs!.size).toBeGreaterThan(0);
  });

  it("decodes the committed backfill without fetching its transactions again", async () => {
    const { f, reader } = chainFrom();
    const lanes = createLanes([{ name: "a", client: reader, perSecond: 100_000 }]);
    const tail = { getBlockNumber: async () => f.toBlock + 2n, getLogs: async () => { throw gap; } };
    const chain = rabdiReader(NETWORKS.rabdi, tail as never, lanes);
    const { db } = tempDb();
    const store = createIndexStore(db);
    const state = { chainId: NETWORKS.rabdi.chainId, genesisHash: "0x00" as const, indexedBlock: f.fromBlock - 1n, chainHead: f.toBlock + 2n, syncedAtMs: 0n };
    store.writeState(state);
    const cache = createCalldataCache();
    await syncEvents(chain, store, state, { rememberInputs: cache.remember });
    const enricher = createEnricher(db, async () => { throw new Error("unexpected transaction RPC"); }, { cachedInput: cache.get, format: "rabdi" });
    const creates = toEvents(f.logs).filter((e) => e.kind === "created").length;
    expect(creates).toBeGreaterThan(0);
    expect(await enricher.run(0n, 100, 0n)).toMatchObject({ written: creates, failed: 0 });
  });

  it("recognizes the node's history gap and nothing else", () => {
    expect(isHistoryGap(gap)).toBe(true);
    expect(isHistoryGap(new Error("rate limited"))).toBe(false);
  });
});

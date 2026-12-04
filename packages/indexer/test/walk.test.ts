import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS, NETWORKS } from "@arkiv-agent/core";
import { encodeAbiParameters, encodeEventTopics, encodeFunctionData, type Hex, type Log } from "viem";
import { describe, expect, it } from "vitest";
import { EXECUTE_ABI } from "../src/abi.ts";
import { toEvents } from "../src/chain.ts";
import { createLanes } from "../src/lanes.ts";
import { isHistoryGap, rabdiReader } from "../src/reader.ts";
import { type BlockReader, isHousekeeping, walkEvents } from "../src/walk.ts";
import { fixture } from "./helpers.ts";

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

/** The recorded Rabdi window served as blocks and receipts, each block led by its housekeeping transaction. */
function chainFrom(f = fixture("rabdi")) {
  const receipts: Hex[] = [];
  const txBlock = new Map(f.logs.map((l) => [l.transactionHash, l.blockNumber]));
  const reader: BlockReader = {
    getBlock: async ({ blockNumber }) => ({
      transactions: [
        { hash: `0x${blockNumber.toString(16).padStart(64, "0")}` as Hex, to: ARKIV_ADDRESS, input: HOUSEKEEPING },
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
    const events = await walkEvents(lanes, f.fromBlock, f.toBlock);
    expect(events.length).toBe(f.logs.length);
    expect(events).toEqual(toEvents(f.logs));
    expect(receipts.length).toBe(Object.keys(f.inputs).length);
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
    expect(await r.events(f.fromBlock, f.toBlock, f.toBlock + 10_000n)).toHaveLength(f.logs.length);
    expect(getLogsCalls).toBe(0);
    expect(await r.events(f.fromBlock, f.toBlock, f.toBlock + 10n)).toEqual([]);
    expect(getLogsCalls).toBe(1);
    failNext = true;
    expect(await r.events(f.fromBlock, f.toBlock, f.toBlock + 10n)).toHaveLength(f.logs.length);
  });

  it("recognizes the node's history gap and nothing else", () => {
    expect(isHistoryGap(gap)).toBe(true);
    expect(isHistoryGap(new Error("rate limited"))).toBe(false);
  });
});

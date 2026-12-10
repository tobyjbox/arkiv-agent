// Rabdi history without eth_getLogs: the node answers getLogs only inside a hot window of ~800 blocks
// (older blocks with a user write fail `golemdb segment_range_of … NotImplemented`, docs/rabdi-spike.md).
// Blocks (with their transactions) and receipts work at any age, and receipts carry the same entity
// event logs, so a span is read block by block into the same events `readEvents` returns. Receipts
// are read only for blocks whose logs bloom can hold an entity event (bloom.ts: no false negatives).
import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS } from "@arkiv-agent/core";
import { type Hex, type Log, parseEventLogs } from "viem";
import { mayHoldEntityEvents } from "./bloom.ts";
import { decodeOps } from "./calldata.ts";
import { type EntityEvent, type RawLog, toEvents } from "./chain.ts";
import type { Lanes } from "./lanes.ts";

type Tx = { hash: Hex; to: Hex | null; input: Hex };
/** The two reads a walk needs, as viem's public client has them. */
export type BlockReader = {
  getBlock(args: { blockNumber: bigint; includeTransactions: true }): Promise<{ logsBloom: Hex | null; transactions: readonly Tx[] }>;
  getTransactionReceipt(args: { hash: Hex }): Promise<{ status: "success" | "reverted"; logs: readonly Log[] }>;
};

/** Calls per JSON-RPC batch (T08: 20-call batches; each call counts against the budget). */
export const WALK_BATCH = 20;

const REGISTRY = ARKIV_ADDRESS.toLowerCase();

/** Rabdi's per-block housekeeping transaction: an `execute([])` to the registry, with no entity events. */
export function isHousekeeping(tx: Tx): boolean {
  if (tx.to?.toLowerCase() !== REGISTRY) return false;
  try {
    return decodeOps(tx.input).length === 0;
  } catch {
    return false;
  }
}

const chunks = <T>(items: readonly T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

export type WalkOptions = {
  /** Calls per JSON-RPC batch. */
  batch?: number;
  /** Skip receipts of blocks whose bloom rules out entity events (off only to measure or compare). */
  bloomSkip?: boolean;
};

/** Entity events in chain order, plus the calldata the decoder can reuse for creates and patches. */
export async function walkEvents(lanes: Lanes<BlockReader>, from: bigint, to: bigint, { batch = WALK_BATCH, bloomSkip = true }: WalkOptions = {}) {
  const numbers = Array.from({ length: Number(to - from + 1n) }, (_, i) => from + BigInt(i));
  const blocks = await Promise.all(chunks(numbers, batch).map((part) =>
    lanes.run(part.length, (c) => Promise.all(part.map((blockNumber) => c.getBlock({ blockNumber, includeTransactions: true }))))));
  const transactions = blocks.flat().filter((b) => !bloomSkip || mayHoldEntityEvents(b.logsBloom))
    .flatMap((b) => b.transactions.filter((tx) => !isHousekeeping(tx)));
  const hashes = transactions.map((tx) => tx.hash);
  const receipts = await Promise.all(chunks(hashes, batch).map((part) =>
    lanes.run(part.length, (c) => Promise.all(part.map((hash) => c.getTransactionReceipt({ hash }))))));
  const logs = receipts.flat().filter((r) => r.status === "success")
    .flatMap((r) => r.logs.filter((l) => l.address.toLowerCase() === REGISTRY));
  const events: EntityEvent[] = toEvents(parseEventLogs({ abi: ENTITY_EVENTS_ABI, logs: logs as Log[], strict: true }) as unknown as RawLog[]);
  const needed = new Set(events.filter((e) => e.kind === "created" || e.kind === "patched").map((e) => e.tx));
  const inputs = new Map(transactions.filter((tx) => needed.has(tx.hash)).map((tx) => [tx.hash, tx.input]));
  return { events, inputs };
}

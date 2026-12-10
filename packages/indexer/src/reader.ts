import type { Network, RabdiClient, TiramisuClient } from "@arkiv-agent/core";
import type { Hex } from "viem";
import { type EntityEvent, MAX_SPAN, readEvents } from "./chain.ts";
import type { Lanes } from "./lanes.ts";
import { type BlockReader, walkEvents } from "./walk.ts";

export type ChainSpan = { events: EntityEvent[]; inputs?: ReadonlyMap<Hex, Hex> };

/** Where a network's entity events come from: the one thing that differs between Tiramisu and Rabdi indexing. */
export type ChainReader = {
  network: Network;
  /** Blocks per span: each span is read, then written atomically with the cursor. */
  span: bigint;
  /** Spans read ahead while one is written (a walk is latency-bound, so Rabdi keeps several in flight). */
  lookahead: number;
  head(): Promise<bigint>;
  /** `clientVersion` is the node build (`web3_clientVersion`), or null when the node won't say. */
  identity(): Promise<{ chainId: number; genesisHash: Hex; clientVersion?: string | null }>;
  /** Read [from, to] in chain order; `head` is the chain head this sync tick saw. */
  readSpan(from: bigint, to: bigint, head: bigint): Promise<ChainSpan>;
};

type Client = TiramisuClient | RabdiClient;
type LogClient = Parameters<typeof readEvents>[0];

const identity = (client: Client) => async () => {
  const [chainId, genesis, clientVersion] = await Promise.all([
    client.getChainId(), client.getBlock({ blockNumber: 0n }),
    // Both SDK lines' clients share viem's request, but their RPC schemas differ, so the union isn't callable.
    (client.request as (args: { method: "web3_clientVersion" }) => Promise<string>)({ method: "web3_clientVersion" }).catch(() => null),
  ]);
  return { chainId, genesisHash: genesis.hash, clientVersion };
};

/** Tiramisu: `eth_getLogs` at any age, in spans of up to 5,000 blocks (unchanged from before networks). */
export const tiramisuReader = (network: Network, client: TiramisuClient): ChainReader => ({
  network, span: MAX_SPAN, lookahead: 1, head: () => client.getBlockNumber(), identity: identity(client),
  readSpan: async (from, to) => ({ events: await readEvents(client, from, to) }),
});

/** Rabdi answers `eth_getLogs` only this many blocks behind its head (spike: ~730 to 830), with margin. */
export const RABDI_HOT_WINDOW = 600n;
/** Rabdi spans: a getLogs page inside the hot window, or ~1 s of walking at the full A11 budget. */
export const RABDI_SPAN = 500n;

/** Spans in flight on Rabdi: enough to keep both lanes' budgets busy through request latency. */
export const RABDI_LOOKAHEAD = 6;

/** The node's answer for getLogs on a block outside its hot window (docs/rabdi-spike.md). */
export const isHistoryGap = (error: unknown) =>
  /segment_range_of|NotImplemented/.test(error instanceof Error ? `${error.message} ${String((error as { cause?: { message?: string } }).cause?.message ?? "")}` : String(error));

/**
 * Rabdi: the live tail reads `eth_getLogs`; anything older than the hot window (the first backfill,
 * or catching up after the indexer was down for over ~20 min) walks blocks and receipts. A tail
 * span that hits the node's history gap falls back to the walk, so if Arkiv serves history getLogs
 * one day, only the hot-window check stays.
 */
export const rabdiReader = (network: Network, tail: RabdiClient, lanes: Lanes<BlockReader>): ChainReader => ({
  network, span: RABDI_SPAN, lookahead: RABDI_LOOKAHEAD, head: () => tail.getBlockNumber(), identity: identity(tail),
  readSpan: async (from, to, head) => {
    if (to + RABDI_HOT_WINDOW < head) return walkEvents(lanes, from, to);
    try {
      return { events: await readEvents(tail as unknown as LogClient, from, to) };
    } catch (error) {
      if (!isHistoryGap(error)) throw error;
      return walkEvents(lanes, from, to);
    }
  },
});

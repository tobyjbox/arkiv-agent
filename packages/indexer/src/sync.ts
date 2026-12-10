import { isUnprobedClient } from "@arkiv-agent/core";
import { FEED_WINDOW_BLOCKS, type IndexStore as Store, type SyncRow } from "@arkiv-agent/db";
import type { Hex } from "viem";
import type { ChainReader, ChainSpan } from "./reader.ts";

/** Feed rows older than the window are never written, so a backfill does not flood the feed. */
export const feedFloor = (head: bigint) => (head > FEED_WINDOW_BLOCKS ? head - FEED_WINDOW_BLOCKS : 0n);

/** Index up to head minus this, so a shallow reorg near the tip is not indexed (no reorg handling). */
export const CONFIRMATIONS = 2n;

export type SyncResult = { from: bigint; to: bigint; head: bigint; events: number };
export type Progress = (p: { to: bigint; target: bigint; events: number }) => void;
type SyncOptions = { onProgress?: Progress; rememberInputs?: (inputs: ReadonlyMap<Hex, Hex>) => void };

/**
 * Refuses an index built on another chain: a testnet reset keeps the chain id, not block 0. Also
 * refuses an endpoint that is not the network's chain (an RPC override pointing elsewhere). Warns,
 * without refusing, when the node build isn't the one the network's capability flags were probed on.
 */
export async function openChain(reader: ChainReader, store: Store, warn: (message: string) => void = console.warn): Promise<SyncRow> {
  const { chainId, genesisHash, clientVersion } = await reader.identity();
  const { name, chainId: expected, env } = reader.network;
  if (chainId !== expected) throw new Error(`The ${name} endpoint serves chain ${chainId}, not ${name} (${expected}). Check ${env.rpcUrl}.`);
  if (clientVersion && isUnprobedClient(reader.network, clientVersion)) {
    warn(`${name} runs ${clientVersion.slice(0, 60)}; ArkivAgent's ${name} settings were checked on ${reader.network.probedClient}. If reads fail, the node's API may have changed.`);
  }
  const state = store.readState();
  if (state && (state.chainId !== chainId || state.genesisHash !== genesisHash)) {
    throw new Error(`The ${name} index belongs to another chain (block 0 ${state.genesisHash}, now ${genesisHash}). Delete it to rebuild.`);
  }
  if (state) return state;
  const fresh = { chainId, genesisHash, indexedBlock: 0n, chainHead: 0n, syncedAtMs: BigInt(Date.now()) };
  store.writeState(fresh);
  return fresh;
}

/** Replays entity events from the cursor to the confirmed head. Safe to stop and re-run at any point. */
export async function syncEvents(reader: ChainReader, store: Store, state: SyncRow, { onProgress, rememberInputs }: SyncOptions = {}): Promise<SyncResult> {
  const head = await reader.head();
  const target = head - CONFIRMATIONS;
  const floor = feedFloor(target);
  const from = state.indexedBlock + 1n;
  const end = (start: bigint) => (start + reader.span - 1n < target ? start + reader.span - 1n : target);
  let events = 0;
  // Read up to `lookahead` spans ahead while the oldest is written, in order.
  const pending: { to: bigint; read: Promise<ChainSpan> }[] = [];
  let next = from;
  const fill = () => {
    while (next <= target && pending.length <= reader.lookahead) {
      const to = end(next);
      const read = reader.readSpan(next, to, head);
      read.catch(() => {}); // awaited in order below; this only stops an unhandled-rejection warning
      pending.push({ to, read });
      next = to + 1n;
    }
  };
  fill();
  for (let span = pending.shift(); span; span = pending.shift()) {
    const { events: batch, inputs } = await span.read;
    fill();
    store.applySpan(batch, span.to, floor, { ...state, chainHead: head, syncedAtMs: BigInt(Date.now()) });
    if (inputs?.size) rememberInputs?.(inputs);
    events += batch.length;
    onProgress?.({ to: span.to, target, events });
  }
  if (from > target) store.writeState({ ...state, indexedBlock: state.indexedBlock, chainHead: head, syncedAtMs: BigInt(Date.now()) });
  // Caught up with the head: from now on the history is complete (the A09 `historyStatus`).
  store.markHistoryComplete(BigInt(Date.now()));
  return { from, to: target, head, events };
}

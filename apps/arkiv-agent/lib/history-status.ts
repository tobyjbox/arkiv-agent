import { historyStatus, readCursor, readDb } from "@arkiv-agent/db";
import type { HistoryView } from "./history-copy";
import { BLOCK_SECONDS } from "./format";
import type { NetworkId } from "./network";

/** T04's contract (A09): how much of a network's history its own index holds. */
export { historyStatus };

/**
 * What the client needs to show it. The incomplete-from day is worked out here, once per request,
 * from the blocks still to walk at the measured block time, so server and client render the same.
 */
export function historyView(network: NetworkId, now = Date.now()): HistoryView {
  const h = historyStatus(network);
  if (h.state !== "loading") return { state: h.state };
  const c = readCursor(readDb(network));
  if (!c) return { state: "loading", percent: h.percent };
  const behindS = Math.max(0, c.chainHead - c.indexedBlock) * BLOCK_SECONDS;
  return { state: "loading", percent: h.percent, indexedBlock: c.indexedBlock, chainHead: c.chainHead, incompleteFrom: new Date(now - behindS * 1000).toISOString().slice(0, 10) };
}

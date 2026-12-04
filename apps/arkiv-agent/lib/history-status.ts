import { indexStatus } from "@arkiv-agent/db";
import type { HistoryStatus, HistoryView } from "./history-copy";
import type { NetworkId } from "./network";

export type { HistoryStatus, HistoryView };

/**
 * How much of a network's history its index holds: T04's contract (A09), `historyStatus(network)`
 * from packages/db. STUB until T04 merges: there is one index today, Tiramisu's, so Tiramisu is
 * complete once built and every other network is not built. At T04's merge this file re-exports theirs.
 */
export function historyStatus(network: NetworkId): HistoryStatus {
  if (network !== "tiramisu") return { state: "not-built" };
  return indexStatus() === "ready" ? { state: "complete" } : { state: "not-built" };
}

export const historyView = (h: HistoryStatus): HistoryView =>
  ({ state: h.state, ...(h.percent !== undefined && { percent: h.percent }), ...(h.oldestBlock !== undefined && { oldestBlock: h.oldestBlock.toString() }) });

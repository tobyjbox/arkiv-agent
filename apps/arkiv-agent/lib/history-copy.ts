// History copy (design/08 §2 "Network still indexing"). Client-safe: no db import; the server
// side is history-status.ts.

/** T04's contract, `historyStatus(network)` (A09). */
export type HistoryStatus = { state: "complete" | "loading" | "not-built"; percent?: number; oldestBlock?: bigint };

/** Serializable for the client: the layout passes it through NetworkProvider. */
export type HistoryView = { state: HistoryStatus["state"]; percent?: number; oldestBlock?: string };


/** Blocks walked over the head, rounded down: never claim more than is done (design/08 §2). */
export const historyPercent = (h: HistoryView) => Math.floor(h.percent ?? 0);

/** Sync indicator text while history loads: "History loading · 54%", short "History 54%" at 375 px. */
export const historySyncText = (h: HistoryView) => ({ long: `History loading · ${historyPercent(h)}%`, short: `History ${historyPercent(h)}%` });

/** The one-line banner on history pages. The walk runs newest-first, so the done end is the recent one. */
export function historyBanner(h: HistoryView, name: string): string {
  const from = h.oldestBlock ? `blocks ${Number(h.oldestBlock).toLocaleString("en-US")} to the head are indexed (${historyPercent(h)}%)` : `${historyPercent(h)}% indexed`;
  const before = h.oldestBlock ? ` Charts before block ${Number(h.oldestBlock).toLocaleString("en-US")} are incomplete.` : " Charts are incomplete until it ends.";
  return `${name} history is still loading: ${from}.${before}`;
}

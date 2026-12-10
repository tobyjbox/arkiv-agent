// History copy (design/08 §2 "Network still indexing"). Client-safe: no db import; the server side
// is history-status.ts. T04 walks history forward from genesis, so the done end is the old one and
// the recent end is what's missing.

import { type HistoryPace, NO_PACE } from "./history-pace";

/**
 * Serializable for the client (the layout passes it through NetworkProvider). While loading:
 * blocks walked and the head at the last sync, and the UTC day from which charts are incomplete.
 */
export type HistoryView = {
  state: "complete" | "loading" | "not-built";
  percent?: number; indexedBlock?: number; chainHead?: number; incompleteFrom?: string;
};

/** Blocks walked over the head, rounded down: never claim more than is done. */
export const historyPercent = (h: HistoryView) => Math.floor(h.percent ?? 0);

/** The indicator's bar shows only while history loads and isn't at 100% yet (same floored percent as the text). */
export const showsHistoryBar = (h: HistoryView) => h.state === "loading" && historyPercent(h) < 100;

/**
 * Sync indicator text while history loads: "History loading · 54%", short "History 54%" at 375 px. With a
 * measured pace (A17), `pace` adds the throughput and time left where the top bar has room, and
 * `full` says everything, finish time included, for the tooltip and the accessible name.
 */
export function historySyncText(h: HistoryView, pace: HistoryPace = NO_PACE) {
  const long = `History loading · ${historyPercent(h)}%`;
  const join = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ");
  return {
    long, short: `History ${historyPercent(h)}%`,
    pace: join(long, pace.throughput, pace.eta),
    full: join(long, pace.throughput, pace.eta, pace.finish && `finishes around ${pace.finish}`),
  };
}

const n = (x: number) => x.toLocaleString("en-US");
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** The one-line banner on history pages, with the real block range. */
export function historyBanner(h: HistoryView, name: string): string {
  if (h.indexedBlock === undefined || h.chainHead === undefined) return `${name} history is still loading: ${historyPercent(h)}% indexed. Charts are incomplete until it ends.`;
  const from = h.incompleteFrom ? ` Charts from about ${day(h.incompleteFrom)} on are incomplete.` : " Recent charts are incomplete.";
  return `${name} history is still loading: blocks 1 to ${n(h.indexedBlock)} of ${n(h.chainHead)} indexed.${from}`;
}

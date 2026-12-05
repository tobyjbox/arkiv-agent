// History backfill pace for the top-bar badge (A17): throughput and projected completion, derived on the
// client from the change feed's 5 s polls. The decode bar's honesty rules apply as is (design/07): no
// rate before 3 polls over 30 s, no ETA before 60 s of progress, and the ETA moves at most 50% a poll.

import { formatEta, rate, type Sample, type Tracker, track } from "./decode-progress";

/** One poll's cursor. `waiting` is the blocks still to walk, so the decode tracker's rules apply unchanged. */
export type HistorySample = Sample & { indexed: number };
export type HistoryTracker = Tracker<HistorySample>;

/**
 * Stamped with the poll time, not the indexer's: a stalled indexer then reads as no progress, so the rate
 * and ETA disappear rather than freeze on the last good stretch.
 */
export function trackHistory(t: HistoryTracker | null, at: number, indexed: number, head: number): HistoryTracker {
  return track(t, { at, waiting: Math.max(0, head - indexed), indexed });
}

/** Blocks indexed per second over the tracker's window, or null until it spans enough polls. */
export function throughput(samples: readonly HistorySample[]): number | null {
  const r = rate(samples.map((s) => ({ at: s.at, waiting: -s.indexed })));
  return r === null ? null : r / 60;
}

/** "~170 blocks/s": two significant figures. */
export const formatThroughput = (perS: number) => `~${Number(perS.toPrecision(2)).toLocaleString("en")} blocks/s`;

/** As the decode bar says it up to 90 min; then hours and minutes to the nearest 10, and days past 48 h. */
export function formatHistoryEta(minutes: number): string {
  if (minutes <= 90) return formatEta(minutes);
  if (minutes >= 48 * 60) return `about ${Math.round(minutes / 1440)} days left`;
  const tens = Math.round(minutes / 10) * 10;
  const m = tens % 60;
  return `about ${Math.floor(tens / 60)} h${m ? ` ${m} min` : ""} left`;
}

type Zone = { locale?: string; timeZone?: string };

/** Local finish time, "14:05", with the weekday when it isn't today ("Sat 02:10"). */
export function finishAt(now: number, minutes: number, { locale = "en-GB", timeZone }: Zone = {}): string {
  const end = new Date(now + minutes * 60_000);
  const day = (d: Date) => d.toLocaleDateString(locale, { timeZone });
  const time = end.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone });
  return day(end) === day(new Date(now)) ? time : `${end.toLocaleDateString(locale, { weekday: "short", timeZone })} ${time}`;
}

/** Blocks walked over the head, rounded down and never 100 while loading: the server's rule, per poll. */
export const livePercent = (indexed: number, head: number) => (head > 0 ? Math.min(99, Math.floor((indexed * 100) / head)) : 0);

export type HistoryPace = { throughput: string | null; eta: string | null; finish: string | null };
export const NO_PACE: HistoryPace = { throughput: null, eta: null, finish: null };

/** What the badge can honestly say: nothing while the index isn't moving forward. */
export function historyPace(t: HistoryTracker | null, now: number, zone?: Zone): HistoryPace {
  const r = t && throughput(t.samples);
  if (!t || !r || r <= 0) return NO_PACE;
  const eta = t.eta;
  return { throughput: formatThroughput(r), eta: eta === null ? null : formatHistoryEta(eta), finish: eta === null ? null : finishAt(now, eta, zone) };
}

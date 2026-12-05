import { describe, expect, it } from "vitest";
import { finishAt, formatHistoryEta, formatThroughput, historyPace, type HistoryTracker, livePercent, NO_PACE, throughput, trackHistory } from "./history-pace";

const HEAD = 1_540_000;
const UTC = { timeZone: "UTC" };
const T0 = Date.parse("2026-12-05T10:00:00Z");

/** Polls every 5 s from T0 with the indexer walking `perS` blocks a second from block `from`. */
function polls(count: number, perS: number, from = 300_000, t: HistoryTracker | null = null, start = T0): HistoryTracker {
  for (let i = 0; i < count; i++) t = trackHistory(t, start + i * 5_000, from + perS * 5 * i, HEAD);
  return t!;
}

describe("history pace", () => {
  it("says nothing until 3 polls span 30 s", () => {
    expect(historyPace(polls(3, 170), T0, UTC)).toEqual(NO_PACE);
    expect(historyPace(polls(7, 170), T0, UTC).throughput).toBe("~170 blocks/s");
  });

  it("measures throughput from the indexed block, not the shrinking gap", () => {
    expect(throughput(polls(13, 170).samples)).toBeCloseTo(170);
  });

  it("waits 60 s of measured progress for the ETA, then counts the blocks left at that rate", () => {
    // The rate exists from the poll at 30 s, so the ETA from the one at 90 s.
    expect(historyPace(polls(18, 170), T0, UTC).eta).toBeNull();
    const t = polls(19, 170);
    expect(t.eta).toBeCloseTo((HEAD - t.samples.at(-1)!.indexed) / 170 / 60);
    expect(historyPace(t, T0, UTC)).toEqual({ throughput: "~170 blocks/s", eta: "about 2 h left", finish: "12:00" });
  });

  it("moves the ETA at most 50% a poll when the rate jumps", () => {
    const steady = polls(19, 170);
    const last = steady.samples.at(-1)!;
    const burst = trackHistory(steady, last.at + 5_000, last.indexed + 50_000, HEAD);
    expect(burst.eta).toBeGreaterThanOrEqual(steady.eta! * 0.5);
  });

  it("drops rate and ETA once a stalled indexer shows no progress across the window", () => {
    const moving = polls(19, 170);
    const stalled = polls(13, 0, moving.samples.at(-1)!.indexed, moving, moving.samples.at(-1)!.at + 5_000);
    expect(historyPace(stalled, T0, UTC)).toEqual(NO_PACE);
  });
});

describe("history pace copy", () => {
  it("keeps two significant figures of throughput", () => {
    expect(formatThroughput(1_734.2)).toBe("~1,700 blocks/s");
    expect(formatThroughput(0.43)).toBe("~0.43 blocks/s");
  });
  it("says hours and minutes to the nearest 10 past 90 min, days past 48 h", () => {
    expect(formatHistoryEta(45)).toBe("about 45 min left");
    expect(formatHistoryEta(150)).toBe("about 2 h 30 min left");
    expect(formatHistoryEta(177)).toBe("about 3 h left");
    expect(formatHistoryEta(60 * 72)).toBe("about 3 days left");
  });
  it("gives the local finish time, with the weekday when it isn't today", () => {
    expect(finishAt(T0, 125, UTC)).toBe("12:05");
    expect(finishAt(T0, 15 * 60, UTC)).toBe("Sun 01:00");
  });
  it("rounds the live percentage down and never says 100 while loading", () => {
    expect(livePercent(831_599, HEAD)).toBe(53);
    expect(livePercent(HEAD, HEAD)).toBe(99);
    expect(livePercent(5, 0)).toBe(0);
  });
});

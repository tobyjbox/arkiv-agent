import { describe, expect, it } from "vitest";
import { historyBanner, historySyncText } from "./history-copy";

describe("history copy", () => {
  it("rounds the percentage down", () => {
    expect(historySyncText({ state: "loading", percent: 54.9 })).toMatchObject({ long: "History loading · 54%", short: "History 54%" });
  });
  it("adds the measured pace only when there is one", () => {
    const h = { state: "loading", percent: 54 } as const;
    expect(historySyncText(h)).toMatchObject({ eta: "History loading · 54%", pace: "History loading · 54%", full: "History loading · 54%" });
    expect(historySyncText(h, { throughput: "~170 blocks/s", eta: "about 2 h 30 min left", finish: "14:05" })).toMatchObject({
      eta: "History loading · 54% · about 2 h 30 min left",
      pace: "History loading · 54% · ~170 blocks/s · about 2 h 30 min left",
      full: "History loading · 54% · ~170 blocks/s · about 2 h 30 min left · finishes around 14:05",
    });
    expect(historySyncText(h, { throughput: "~170 blocks/s", eta: null, finish: null }).eta).toBe("History loading · 54%");
  });
  it("names the network, the real block range and the day charts go incomplete", () => {
    expect(historyBanner({ state: "loading", percent: 53, indexedBlock: 812_400, chainHead: 1_508_000, incompleteFrom: "2026-10-30" }, "Rabdi"))
      .toBe("Rabdi history is still loading: blocks 1 to 812,400 of 1,508,000 indexed. Charts from about 30 Oct on are incomplete.");
  });
  it("says only the percentage without a cursor", () => {
    expect(historyBanner({ state: "loading", percent: 3 }, "Rabdi")).toBe("Rabdi history is still loading: 3% indexed. Charts are incomplete until it ends.");
  });
});

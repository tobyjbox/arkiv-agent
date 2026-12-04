import { describe, expect, it } from "vitest";
import { historyBanner, historySyncText } from "./history-copy";
import { historyView } from "./history-status";

describe("history copy", () => {
  it("rounds the percentage down", () => {
    expect(historySyncText({ state: "loading", percent: 54.9 })).toEqual({ long: "History loading · 54%", short: "History 54%" });
  });
  it("names the network and the real block range", () => {
    expect(historyBanner(historyView({ state: "loading", percent: 46, oldestBlock: 812_400n }), "Rabdi"))
      .toBe("Rabdi history is still loading: blocks 812,400 to the head are indexed (46%). Charts before block 812,400 are incomplete.");
  });
  it("says only the percentage when the oldest block is unknown", () => {
    expect(historyBanner({ state: "loading", percent: 3 }, "Rabdi")).toBe("Rabdi history is still loading: 3% indexed. Charts are incomplete until it ends.");
  });
});

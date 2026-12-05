import { describe, expect, it } from "vitest";
import { historyBanner, historySyncText } from "./history-copy";

describe("history copy", () => {
  it("rounds the percentage down", () => {
    expect(historySyncText({ state: "loading", percent: 54.9 })).toEqual({ long: "History loading · 54%", short: "History 54%" });
  });
  it("names the network, the real block range and the day charts go incomplete", () => {
    expect(historyBanner({ state: "loading", percent: 53, indexedBlock: 812_400, chainHead: 1_508_000, incompleteFrom: "2026-10-30" }, "Rabdi"))
      .toBe("Rabdi history is still loading: blocks 1 to 812,400 of 1,508,000 indexed. Charts from about 30 Oct on are incomplete.");
  });
  it("says only the percentage without a cursor", () => {
    expect(historyBanner({ state: "loading", percent: 3 }, "Rabdi")).toBe("Rabdi history is still loading: 3% indexed. Charts are incomplete until it ends.");
  });
});

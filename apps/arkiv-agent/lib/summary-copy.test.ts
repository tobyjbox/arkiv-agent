import { describe, expect, it } from "vitest";
import { gatewayTimeoutHint, isSummary, networkList, stillSearching, summaryPickerStatus } from "./summary-copy";

describe("summary copy (design/11)", () => {
  it("marks only genesis-seeded networks as summary", () => {
    expect([isSummary("rabdi"), isSummary("tiramisu"), isSummary("sorbet")]).toEqual([false, false, true]);
  });

  it("lists the networks in menu order", () => {
    expect(networkList()).toBe("Rabdi, Tiramisu and Sorbet");
    expect(networkList(["rabdi", "tiramisu"])).toBe("Rabdi and Tiramisu");
    expect(networkList(["sorbet"])).toBe("Sorbet");
  });

  it("says the summary isn't built on a live index, and keeps the events index's own states", () => {
    expect(summaryPickerStatus("Live · block 1,881,500")).toBe("Live · summary not built");
    expect(summaryPickerStatus("Index not built")).toBe("Index not built");
    expect(summaryPickerStatus("History loading · 6%")).toBe("History loading · 6%");
  });

  it("names no invented counts while the summary doesn't exist", () => {
    expect(stillSearching("Sorbet")).toBe("Still searching all of Sorbet's records…");
    expect(gatewayTimeoutHint("sorbet")).toMatch(/chainid or blocknumber/);
    expect(gatewayTimeoutHint("tiramisu")).not.toMatch(/chainid/);
    expect(`${stillSearching("Sorbet")} ${gatewayTimeoutHint("sorbet")}`).not.toMatch(/\d/);
  });
});

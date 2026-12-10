import { describe, expect, it } from "vitest";
import {
  figureText, financialsSeededNote, gatewayTimeoutHint, genesisMarker, insightsSeededCaption, isSummary, networkList, nodeRecords,
  type SeedView, seedPercent, stillSearching, stripCopy, summaryPickerStatus, summarySyncText,
} from "./summary-copy";

const BUILT: SeedView = { state: "built", seeded: 15_712_096, written: 123_074, asOfBlock: 1_881_500 };
const IMPORTING: SeedView = { state: "importing", written: 123_074, done: 6_600_000, total: 15_712_096, asOfBlock: 1_881_500 };
const MISSING: SeedView = { state: "missing", written: 123_074 };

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

  it("shows the summary's state in the picker line, only on a live index", () => {
    expect(summaryPickerStatus("Live · block 1,881,500", MISSING)).toBe("Live · summary not built");
    expect(summaryPickerStatus("Live · block 1,881,500", IMPORTING)).toBe("Live · summary loading · 42%");
    expect(summaryPickerStatus("Live · block 1,881,500", BUILT)).toBe("Live · block 1,881,500");
    expect(summaryPickerStatus("Index not built", IMPORTING)).toBe("Index not built");
  });

  it("rounds summary progress down and never past 100", () => {
    expect(seedPercent({ done: 999, total: 1_000 })).toBe(99);
    expect(seedPercent({ done: 2, total: 1 })).toBe(100);
    expect(seedPercent({ done: 0, total: 0 })).toBe(0);
    expect(summarySyncText(42)).toMatchObject({ long: "Summary loading · 42%", short: "Summary 42%" });
  });

  it("words the source strip for each state with real counts (design/11 §2, §5)", () => {
    expect(stripCopy(BUILT)).toEqual({
      tone: "info", title: "Summary view.",
      body: "15.7M records seeded at genesis are shown as counts, field stats and a sample. 123k records written since are shown in full. As of block 1,881,500.",
      short: "Summary view · 15.7M seeded, 123k written",
    });
    expect(stripCopy(IMPORTING)).toMatchObject({ tone: "warn", title: "Seeded data is loading: 6.6M of 15.7M records summarised.", short: "Seeded data loading · 42%" });
    expect(stripCopy(MISSING)).toMatchObject({ tone: "warn", title: "Seeded data isn't loaded yet.", body: expect.stringContaining("Only the 123k written records are shown.") });
    // No events index, or no view at all: no counts.
    expect(`${stripCopy({ state: "missing", written: null }).body}${stripCopy(null).body}`).not.toMatch(/\d/);
  });

  it("uses the seeded count in Insights, Financials and Ask only once the summary is built", () => {
    expect(insightsSeededCaption(BUILT)).toBe("Written records only. 15.7M seeded at genesis aren't counted as creates.");
    expect(insightsSeededCaption(MISSING)).not.toMatch(/\d/);
    expect(genesisMarker(BUILT)).toBe("Genesis · 15.7M records seeded");
    expect(genesisMarker(IMPORTING)).toBe("Genesis · records seeded");
    expect(financialsSeededNote("Sorbet", BUILT)).toEqual({ title: "No fees on seeded data.", body: "Sorbet's 15.7M seeded records were placed at genesis without transactions, so they cost nothing and aren't in these charts." });
    expect(nodeRecords(BUILT)).toBe(15_835_170);
    expect(nodeRecords(IMPORTING)).toBeNull();
    expect(stillSearching("Sorbet", nodeRecords(BUILT))).toBe("Still searching Sorbet's 15.8M records…");
    expect(gatewayTimeoutHint("sorbet", nodeRecords(BUILT))).toMatch(/^It searches 15\.8M records\./);
  });

  it("marks sampled figures with ~ and the sample size, and leaves exact ones plain", () => {
    expect(figureText({ value: 1_204_331, exact: true })).toEqual({ text: "1,204,331", caption: null });
    expect(figureText({ value: 98, exact: false, sample: 2_000 }, (n) => `${n}%`)).toEqual({ text: "~98%", caption: "From 2,000 sampled records" });
  });
});

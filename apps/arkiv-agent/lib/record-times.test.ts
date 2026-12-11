import { describe, expect, it } from "vitest";
import { activityText, createdText, expiresText, isSeededOnly, SEEDED_AT_GENESIS } from "./record-times";

const MAX_U64 = (2n ** 64n - 1n).toString();

describe("record times in Ask results", () => {
  it("says a seeded record was placed at genesis and never expires (design/11 Ask)", () => {
    expect(createdText("0", 1_881_500)).toBe("At genesis");
    expect(expiresText(MAX_U64, 1_881_500)).toBe("Never");
  });

  it("keeps ages and lifetimes for written records", () => {
    expect(createdText("1881470", 1_881_500)).toBe(createdText("1881440", 1_881_470));
    expect(createdText("1881470", 1_881_500)).not.toBe("At genesis");
    expect(expiresText("1882400", 1_881_500)).toMatch(/^in /);
  });

  it("shows a dash without a block or a head", () => {
    expect(createdText(null, 1)).toBe("—");
    expect(expiresText("5", null)).toBe("—");
  });
});

describe("seeded datasets in the catalogue and dataset page (QA T04 C5, D4)", () => {
  it("treats a dataset as seeded-only when it has a seed profile and no write after genesis", () => {
    expect(isSeededOnly({ seeded: { records: 1 }, lastWriteBlock: 0 })).toBe(true);
    expect(isSeededOnly({ seeded: { records: 1 }, lastWriteBlock: 1_890_000 })).toBe(false);
    expect(isSeededOnly({ lastWriteBlock: 0 })).toBe(false);
    expect(SEEDED_AT_GENESIS).toBe("Seeded at genesis");
  });

  it("says seeded records have no write events instead of the 7-day no-writes line", () => {
    expect(activityText(0, 168, true)).toEqual({ line: "Records seeded at genesis have no write events, so there is no activity to chart.", note: null });
    expect(activityText(0, 168).line).toBe("No writes in the last 7 days.");
    expect(activityText(48, 24, true).line).toBe("About 2 writes per hour over the last 24 hours (48 in all).");
  });
});

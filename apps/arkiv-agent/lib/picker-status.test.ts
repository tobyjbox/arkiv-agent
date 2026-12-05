import { describe, expect, it } from "vitest";
import { pickerStatus } from "./picker-status";
import { OFFLINE_AFTER_S } from "./sync-state";

const NOW = Date.parse("2026-12-05T11:00:00Z");
const cursor = (ageS: number) => ({ indexedBlock: 2_778_999, syncedAtMs: NOW - ageS * 1000 });
const complete = { state: "complete" } as const;

describe("picker status (design/08 menu, T06 Q5)", () => {
  it("says Live only while the index is syncing", () => {
    expect(pickerStatus(complete, cursor(3), NOW)).toBe("Live · block 2,778,999");
    expect(pickerStatus(complete, cursor(OFFLINE_AFTER_S), NOW)).toBe("Live · block 2,778,999");
  });
  it("agrees with the sync indicator once the index stops moving", () => {
    expect(pickerStatus(complete, cursor(OFFLINE_AFTER_S + 1), NOW)).toBe("Not updating · block 2,778,999");
    expect(pickerStatus(complete, cursor(16 * 3600), NOW)).toBe("Not updating · block 2,778,999");
  });
  it("keeps the history and not-built lines", () => {
    expect(pickerStatus({ state: "loading", percent: 53.9 }, cursor(3), NOW)).toBe("History loading · 53%");
    expect(pickerStatus({ state: "not-built" }, null, NOW)).toBe("Index not built");
  });
});

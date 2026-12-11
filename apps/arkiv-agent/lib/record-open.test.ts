import { describe, expect, it } from "vitest";
import { openRecordLabel } from "./record-open";

describe("dataset page record button (QA T04 D5)", () => {
  it("says the payload comes with a seeded record, and closes when open", () => {
    expect(openRecordLabel(false, true)).toBe("Open record and payload");
    expect(openRecordLabel(false, false)).toBe("Open record");
    expect(openRecordLabel(true, true)).toBe("Close record");
  });
});

import { describe, expect, it } from "vitest";
import { BIG_STEP, clampWidth, defaultWidth, HANDLE, layoutOf, limitsFor, MIN_SIDE, STEP, widthAfterKey } from "./splitter";

describe("record summary splitter (T39)", () => {
  const l = limitsFor(1200);
  it("keeps both sides at least 280 px", () => {
    expect(l).toEqual({ min: MIN_SIDE, max: 1200 - HANDLE - MIN_SIDE });
    expect(clampWidth(100, l)).toBe(280);
    expect(clampWidth(5000, l)).toBe(l.max);
    expect(limitsFor(400)).toEqual({ min: 280, max: 280 });
  });
  it("starts where T27 had it: 440 px or 48%, within the limits", () => {
    expect(defaultWidth(1200)).toBe(440);
    expect(defaultWidth(700)).toBe(336);
  });
  it("moves 16 px per arrow, 64 with Shift, Home and End to the limits", () => {
    expect(widthAfterKey("ArrowLeft", false, 440, l)).toBe(440 + STEP);
    expect(widthAfterKey("ArrowRight", true, 440, l)).toBe(440 - BIG_STEP);
    expect(widthAfterKey("ArrowRight", true, 300, l)).toBe(280);
    expect(widthAfterKey("Home", false, 440, l)).toBe(l.max);
    expect(widthAfterKey("End", false, 440, l)).toBe(280);
    expect(widthAfterKey("Enter", false, 440, l)).toBeNull();
  });
  it("tells the wide bottom pane from the narrower side pane", () => {
    expect(layoutOf(1240)).toBe("wide");
    expect(layoutOf(700)).toBe("narrow");
  });
});

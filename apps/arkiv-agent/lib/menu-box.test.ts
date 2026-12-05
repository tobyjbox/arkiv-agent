import { describe, expect, it } from "vitest";
import { menuBox } from "./menu-box";

const right = (chipLeft: number, b: { width: number; left: number }) => chipLeft + b.left + b.width;

describe("network menu box (design/08 check 9, T06 Q4)", () => {
  it("at 375 px spans the viewport less its gutters, whatever the chip's position", () => {
    const b = menuBox(129, 375);
    expect(b).toEqual({ width: 343, left: -113 });
    expect(129 + b.left).toBe(16);
    expect(right(129, b)).toBe(359);
  });
  it("is 320 px and left-aligned to the chip when it fits", () => {
    expect(menuBox(160, 1280)).toEqual({ width: 320, left: 0 });
  });
  it("moves left only as far as the right gutter needs", () => {
    const b = menuBox(500, 800);
    expect(right(500, b)).toBe(784);
    expect(b.left).toBe(-36);
  });
});

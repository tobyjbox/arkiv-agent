import { describe, expect, it } from "vitest";
import { parseTheme, themeCookie } from "./theme";

describe("parseTheme (design/09 checks 1 and 5)", () => {
  it("keeps the three known values", () => {
    expect(["dark", "light", "system"].map(parseTheme)).toEqual(["dark", "light", "system"]);
  });
  it("is dark with no cookie or an unknown value", () => {
    for (const v of [undefined, null, "", "Light", "blue", "light; x=1"]) expect(parseTheme(v)).toBe("dark");
  });
});

describe("themeCookie", () => {
  it("is first-party, one year, SameSite=Lax, site-wide", () => {
    expect(themeCookie("light")).toBe("theme=light; Path=/; Max-Age=31536000; SameSite=Lax");
  });
});

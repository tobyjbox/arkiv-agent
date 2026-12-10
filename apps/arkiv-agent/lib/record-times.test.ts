import { describe, expect, it } from "vitest";
import { createdText, expiresText } from "./record-times";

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

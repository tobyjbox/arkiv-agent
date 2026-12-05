import { describe, expect, it } from "vitest";
import { interpretedAnnouncement } from "./plan";

describe("interpretation announcement (T06 Q6)", () => {
  it("is singular for one condition or word, plural otherwise", () => {
    expect(interpretedAnnouncement(1, 0)).toBe("Interpreted as 1 condition.");
    expect(interpretedAnnouncement(2, 1)).toBe("Interpreted as 2 conditions. 1 word not used.");
    expect(interpretedAnnouncement(0, 3)).toBe("Interpreted as no conditions. 3 words not used.");
  });
});

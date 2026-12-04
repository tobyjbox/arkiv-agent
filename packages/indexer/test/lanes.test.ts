import { describe, expect, it } from "vitest";
import { createLanes, retryAfterMs } from "../src/lanes.ts";

describe("createLanes (A11)", () => {
  it("spreads calls over lanes by budget", async () => {
    const used: string[] = [];
    const lanes = createLanes([{ name: "keyed", client: "k", perSecond: 4_000 }, { name: "public", client: "p", perSecond: 1_000 }]);
    await Promise.all(Array.from({ length: 50 }, () => lanes.run(20, async (c) => used.push(c))));
    const keyed = used.filter((c) => c === "k").length;
    expect(keyed).toBeGreaterThan(35);
    expect(keyed).toBeLessThan(50);
    expect(lanes.perSecond).toBe(5_000);
  });

  it("moves work off a failing lane and rests it", async () => {
    const lanes = createLanes([{ name: "a", client: "a", perSecond: 10_000 }, { name: "b", client: "b", perSecond: 10_000 }], { maxFailures: 1, restMs: 60_000 });
    const seen: string[] = [];
    const result = await lanes.run(1, async (c) => {
      seen.push(c);
      if (c === "a") throw new Error("down");
      return c;
    });
    expect(result).toBe("b");
    expect(seen).toEqual(["a", "b"]);
    expect(lanes.perSecond).toBe(10_000);
    expect(await lanes.run(1, async (c) => c)).toBe("b");
  });

  it("holds a paused lane back", async () => {
    const lanes = createLanes([{ name: "a", client: "a", perSecond: 10_000 }, { name: "b", client: "b", perSecond: 10 }]);
    lanes.pause("a", 5_000);
    expect(await lanes.run(1, async (c) => c)).toBe("b");
  });

  it("throws the last error when every lane fails", async () => {
    const lanes = createLanes([{ name: "a", client: "a", perSecond: 10_000 }], { maxFailures: 2 });
    await expect(lanes.run(1, async () => { throw new Error("nope"); })).rejects.toThrow("nope");
  });
});

describe("retryAfterMs", () => {
  it("reads seconds or an HTTP date, else waits a second", () => {
    expect(retryAfterMs("3")).toBe(3_000);
    expect(retryAfterMs(new Date(10_000).toUTCString(), 4_000)).toBe(6_000);
    expect(retryAfterMs(null)).toBe(1_000);
    expect(retryAfterMs("soon")).toBe(1_000);
  });
});

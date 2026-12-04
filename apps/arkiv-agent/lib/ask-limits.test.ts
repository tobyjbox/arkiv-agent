import type { AskPlan } from "@arkiv-agent/ask";
import { describe, expect, it } from "vitest";
import { isLimited, rabdiLimits } from "./ask-limits";

const plan = (where: AskPlan["where"]) => ({ datasetId: "d", where, limit: 50, explain: [], ignored: [] }) as unknown as AskPlan;
const cols = [{ name: "type" }, { name: "colour", indexed: false as const }, { name: "project" }];

describe("rabdiLimits", () => {
  it("refuses ne and NOT, removing the whole NOT", () => {
    const l = rabdiLimits(plan({ op: "and", terms: [
      { op: "ne", attr: "type", type: "str", value: "a" },
      { op: "not", term: { op: "eq", attr: "project", type: "str", value: "x" } },
    ] } as never), cols);
    expect(l.map((x) => [x.kind, x.path])).toEqual([["not", [0]], ["not", [1]]]);
    expect(l[0]!.message).toMatch(/has no NOT/);
    expect(isLimited(l, [1, 0])).toBe(true);
  });
  it("refuses unindexed attributes and lists indexed ones", () => {
    const [l] = rabdiLimits(plan({ op: "eq", attr: "colour", type: "str", value: "red" } as never), cols);
    expect(l!.message).toBe("'colour' isn't an indexed attribute on Rabdi, so Arkiv can't filter on it. Remove it, or filter on an indexed one: type, project.");
  });
  it("allows what Rabdi runs", () => {
    expect(rabdiLimits(plan({ op: "eq", attr: "type", type: "str", value: "a" } as never), cols)).toEqual([]);
    expect(rabdiLimits(plan(null), null)).toEqual([]);
  });
});

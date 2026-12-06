import { describe, expect, it } from "vitest";
import { catchUpText, describeChanges } from "./change-summary";

const row = (kind: string, extra: object = {}) => ({ seq: 1, block: "10", kind, entityKey: "0xab", owner: "0xcd", ...extra }) as Parameters<typeof describeChanges>[0][number];

describe("describeChanges (T15)", () => {
  it("is empty when nothing changed", () => {
    expect(describeChanges([])).toBe("");
  });

  it("counts each kind, and labels late decodes, single and batched, as late", () => {
    const text = describeChanges([row("created"), row("created"), row("expired"), row("decoded"), row("decoded-late"), row("decoded-late-batch", { entityKey: "", owner: "", count: 60 })]);
    expect(text).toBe("Last update: 2 created · 1 expired · 1 decoded · 61 decoded late (last written over an hour ago)");
  });

  it("reads a catch-up summary as a span and a count", () => {
    const c = row("caught-up", { entityKey: "", owner: "", fromBlock: "1000", toBlock: "5000", count: 3210 });
    expect(describeChanges([row("created"), c])).toBe("Last update: 1 created · caught up blocks 1,000 to 5,000 (3,210 changes, not listed one by one)");
    expect(catchUpText({ ...c, count: 1 })).toBe("caught up blocks 1,000 to 5,000 (1 change, not listed one by one)");
  });
});

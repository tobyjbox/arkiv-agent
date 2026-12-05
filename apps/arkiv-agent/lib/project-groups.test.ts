import { describe, expect, it } from "vitest";
import { groupByDomain, readPickerMode } from "./project-groups";

const p = (id: string, archetype: string, live: number) => ({ id, live, purpose: { archetype } });

describe("groupByDomain", () => {
  it("puts wallet-named projects after every named one in their group (design/10 Sorting, T34)", () => {
    const wallets = new Set(["big-wallet"]);
    const groups = groupByDomain([p("big-wallet", "health", 900), p("lookout", "health", 20), p("label", "health", 50)], (x) => wallets.has(x.id));
    expect(groups[0]!.projects.map((x) => x.id)).toEqual(["label", "lookout", "big-wallet"]);
  });
  it("groups by purpose, biggest projects first, groups by total live records", () => {
    const groups = groupByDomain([p("a", "health", 10), p("b", "agents", 50), p("c", "health", 70), p("d", "agents", 5)]);
    expect(groups.map((g) => [g.archetype, g.live, g.projects.map((x) => x.id)])).toEqual([
      ["health", 80, ["c", "a"]],
      ["agents", 55, ["b", "d"]],
    ]);
  });

  it("leaves out projects whose purpose is unclear", () => {
    expect(groupByDomain([p("a", "unclear", 999), p("b", "game", 1)]).map((g) => g.archetype)).toEqual(["game"]);
  });

  it("breaks ties by project count, then A to Z", () => {
    const groups = groupByDomain([p("a", "zeta", 10), p("b", "alpha", 5), p("c", "alpha", 5), p("d", "beta", 10)]);
    expect(groups.map((g) => g.archetype)).toEqual(["alpha", "beta", "zeta"]);
  });

  it("is empty for no projects", () => {
    expect(groupByDomain([])).toEqual([]);
  });
});

describe("readPickerMode", () => {
  it("reads domain, and falls back to the list for anything else or a storage error", () => {
    expect(readPickerMode(() => "domain")).toBe("domain");
    expect(readPickerMode(() => "list")).toBe("list");
    expect(readPickerMode(() => "<script>")).toBe("list");
    expect(readPickerMode(() => null)).toBe("list");
    expect(readPickerMode(() => { throw new Error("private mode"); })).toBe("list");
  });
});

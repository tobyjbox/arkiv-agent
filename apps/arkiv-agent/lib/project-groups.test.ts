import { describe, expect, it } from "vitest";
import { groupByDomain, isAllCollapsed, readCollapsed, readPickerMode, toggleCollapsed } from "./project-groups";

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

  it("puts projects whose purpose is unclear in one group, last whatever its size (A56)", () => {
    const groups = groupByDomain([p("a", "unclear", 999), p("b", "game", 1), p("c", "unclear", 5), p("d", "health", 2)]);
    expect(groups.map((g) => [g.archetype, g.projects.map((x) => x.id)])).toEqual([["health", ["d"]], ["game", ["b"]], ["unclear", ["a", "c"]]]);
    expect(groupByDomain([p("a", "unclear", 1)]).map((g) => g.archetype)).toEqual(["unclear"]);
  });

  it("breaks ties by project count, then A to Z", () => {
    const groups = groupByDomain([p("a", "zeta", 10), p("b", "alpha", 5), p("c", "alpha", 5), p("d", "beta", 10)]);
    expect(groups.map((g) => g.archetype)).toEqual(["alpha", "beta", "zeta"]);
  });

  it("gives Betting and predictions its own group, ahead of Unclear (classification-enhance S4)", () => {
    const groups = groupByDomain([p("a", "unclear", 50), p("b", "betting", 3), p("c", "finance", 9)]);
    expect(groups.map((g) => g.archetype)).toEqual(["finance", "betting", "unclear"]);
  });

  it("is empty for no projects", () => {
    expect(groupByDomain([])).toEqual([]);
  });
});

describe("readPickerMode", () => {
  it("reads domain, and falls back to the list for anything else or a storage error", () => {
    expect(readPickerMode(() => "domain")).toBe("domain");
    expect(readPickerMode(() => "writer")).toBe("writer");
    expect(readPickerMode(() => "list")).toBe("list");
    expect(readPickerMode(() => "<script>")).toBe("list");
    expect(readPickerMode(() => null)).toBe("list");
    expect(readPickerMode(() => { throw new Error("private mode"); })).toBe("list");
  });
});

describe("collapsed domains (T41)", () => {
  it("reads the stored list, ignoring junk and storage errors", () => {
    expect([...readCollapsed(() => JSON.stringify(["health", 3, "agents"]))]).toEqual(["health", "agents"]);
    expect(readCollapsed(() => null).size).toBe(0);
    expect(readCollapsed(() => "{not json").size).toBe(0);
    expect(readCollapsed(() => JSON.stringify({ health: true })).size).toBe(0);
    expect(readCollapsed(() => { throw new Error("blocked"); }).size).toBe(0);
  });
  it("toggles one domain without touching the old set", () => {
    const before = new Set(["health"]);
    const after = toggleCollapsed(before, "agents");
    expect([...after].sort()).toEqual(["agents", "health"]);
    expect([...toggleCollapsed(after, "health")]).toEqual(["agents"]);
    expect([...before]).toEqual(["health"]);
  });
  it("is all collapsed only when every shown domain is folded", () => {
    expect(isAllCollapsed(["health", "agents"], new Set(["health"]))).toBe(false);
    expect(isAllCollapsed(["health", "agents"], new Set(["agents", "health", "gone"]))).toBe(true);
    expect(isAllCollapsed([], new Set())).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { createRecencyDepthForce, depthByRecency, depthRange } from "./recency-depth";

const head = 10_000_000;
const week = 302_400;
const hub = (project: string, lastWriteBlock?: number) => ({ kind: "project" as const, project, ...(lastWriteBlock !== undefined ? { lastWriteBlock } : {}) });

describe("map depth by write recency, stretched (T42, T11)", () => {
  it("puts seeded projects (design/11) at the oldest depth, behind every written one", () => {
    const places = depthByRecency([{ kind: "project", project: "sourcify", lastWriteBlock: 0, seeded: true }, hub("load", head - 100), hub("old", head - 9 * week)], head);
    expect([...places.keys()]).toEqual(["load", "old", "sourcify"]);
    expect(places.get("sourcify")).toBe(-1);
  });

  it("spreads projects evenly from nearest (+1, most recent) to furthest (-1, oldest), by rank", () => {
    const places = depthByRecency([hub("b", head - 1_800), hub("a", head), hub("d", head - 10 * week), hub("c", head - 2 * week)], head);
    expect([...places.keys()]).toEqual(["a", "b", "c", "d"]);
    [1, 1 / 3, -1 / 3, -1].forEach((v, i) => expect([...places.values()][i]).toBeCloseTo(v));
  });

  it("no longer piles every project older than a week onto one plane", () => {
    const old = depthByRecency([hub("x", head - 2 * week), hub("y", head - 5 * week), hub("z", head - 9 * week), hub("new", head)], head);
    expect(new Set([old.get("x"), old.get("y"), old.get("z")]).size).toBe(3);
  });

  it("spreads equal ages too, in a stable order, and skips projects without a known last write", () => {
    const places = depthByRecency([hub("q", head - week), hub("p", head - week), hub("legacy"), hub("zero", 0), { kind: "dataset" as const, project: "p", lastWriteBlock: head }], head);
    expect([...places.entries()]).toEqual([["p", 1], ["q", -1]]);
    expect(depthByRecency([hub("only", head)], head).get("only")).toBe(0);
  });

  it("scales the depth range with the layout's width, with a floor before it spreads", () => {
    expect(depthRange([])).toBe(120);
    expect(depthRange([{ x: 1, y: 1 }])).toBe(120);
    expect(depthRange([{ x: 600, y: 800 }, { x: -600, y: -800 }])).toBeCloseTo(850);
  });

  it("pulls datasets with their project, recent forward and old back, and leaves unknown ones alone", () => {
    const recent = { project: "recent", x: 1000, y: 0, z: 0, vz: 0 };
    const dataset = { project: "recent", x: 1000, y: 0, z: 0, vz: 0 };
    const older = { project: "old", x: -1000, y: 0, z: 0, vz: 0 };
    const legacy = { project: "legacy", x: 0, y: 0, z: 0, vz: 0 };
    const force = createRecencyDepthForce();
    force.initialize([recent, dataset, older, legacy]);
    force.setTargets([hub("recent", head), { kind: "dataset", project: "recent", lastWriteBlock: head - week }, hub("old", head - week), hub("legacy")], head);
    force(0.5);
    expect(recent.vz).toBeGreaterThan(0);
    expect(dataset.vz).toBe(recent.vz);
    expect(older.vz).toBe(-recent.vz);
    expect(legacy.vz).toBe(0);
    // The pull is towards ± the range (0.85 × width 1000), not a fixed ±120.
    expect(recent.vz).toBeCloseTo(850 * 0.5 * 0.065);
  });
});

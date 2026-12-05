import { describe, expect, it } from "vitest";
import { describeResults, type MapSearchNode, searchMap } from "./map-search";

const P = (id: string, label: string): MapSearchNode => ({ id, kind: "project", label, project: id });
const D = (id: string, label: string, project: string): MapSearchNode => ({ id, kind: "dataset", label, project });

const NODES: MapSearchNode[] = [
  P("p:canton", "Canton Network"),
  P("p:cant", "cantina"),
  P("p:recant", "Recanted"),
  P("p:other", "Other"),
  D("d:1", "ledger", "p:canton"),
  D("d:2", "validators", "p:canton"),
  D("d:3", "menu", "p:cant"),
  D("d:4", "canton_mirror", "p:other"),
  D("d:5", "notes", "p:other"),
];

describe("searchMap", () => {
  it("is empty for a blank query", () => {
    expect(searchMap(NODES, "   ")).toEqual({ projects: [], datasets: [], total: { projects: 0, datasets: 0 } });
  });

  it("matches projects case-insensitively, ignoring outer spaces, and counts their datasets", () => {
    const r = searchMap(NODES, "  CANTON ");
    expect(r.projects.map((m) => m.id)).toEqual(["p:canton"]);
    expect(r.projects[0]).toMatchObject({ label: "Canton Network", at: [0, 6], datasets: 2 });
  });

  it("finds datasets by their own name or their project's name, own-name matches first", () => {
    const r = searchMap(NODES, "canton");
    expect(r.datasets.map((m) => m.id)).toEqual(["d:4", "d:1", "d:2"]);
    expect(r.datasets[0]).toMatchObject({ at: [0, 6], project: "Other" });
    // Matched through the project: nothing in the dataset's own name to highlight.
    expect(r.datasets[1]).toMatchObject({ at: [0, 0], project: "Canton Network" });
  });

  it("puts a match at the start before one inside the name, then shorter names, then A to Z", () => {
    const r = searchMap(NODES, "cant");
    expect(r.projects.map((m) => m.label)).toEqual(["cantina", "Canton Network", "Recanted"]);
    expect(r.projects[2]!.at).toEqual([2, 6]);
  });

  it("caps each group but keeps the full counts", () => {
    const many = Array.from({ length: 9 }, (_, i) => P(`p:${i}`, `alpha ${i}`));
    const r = searchMap(many, "alpha", 6);
    expect(r.projects).toHaveLength(6);
    expect(r.total).toEqual({ projects: 9, datasets: 0 });
  });

  it("finds nothing for a string on no node", () => {
    expect(searchMap(NODES, "zzz").total).toEqual({ projects: 0, datasets: 0 });
  });
});

describe("describeResults", () => {
  it("says No match, or the counts with plurals", () => {
    expect(describeResults(searchMap(NODES, "zzz"))).toBe("No match.");
    expect(describeResults(searchMap(NODES, "menu"))).toBe("0 projects, 1 dataset.");
    expect(describeResults(searchMap(NODES, "canton"))).toBe("1 project, 3 datasets.");
  });
});

describe("searchMap with inferred names (design/10)", () => {
  const nodes: MapSearchNode[] = [
    { id: "p:guess", kind: "project", label: "Lookout", project: "p:guess", inferred: true },
    { id: "p:real", kind: "project", label: "lookout", project: "p:real" },
    { id: "p:pre", kind: "project", label: "lookoutpost", project: "p:pre" },
    { id: "d:a", kind: "dataset", label: "alert", project: "p:guess" },
  ];
  it("puts a real label above the same inferred name, both above a prefix", () => {
    expect(searchMap(nodes, "≈ Lookout").projects.map((m) => m.id)).toEqual(["p:real", "p:guess", "p:pre"]);
  });
  it("marks inferred projects and datasets under them", () => {
    const r = searchMap(nodes, "lookout");
    expect(r.projects.find((m) => m.id === "p:guess")?.isInferred).toBe(true);
    expect(r.projects.find((m) => m.id === "p:real")?.isInferred).toBe(false);
    expect(r.datasets[0]).toMatchObject({ id: "d:a", project: "Lookout", isInferred: true });
  });
});

import type { GraphNode } from "@arkiv-agent/decode";
import { describe, expect, it } from "vitest";
import { decodeNames, decodeText, mapProjects, namedNodes } from "./decode-names";

const guess = (name: string, token: string, sharedWith = 0, confidence = 0.85) => ({ name, token, from: "dataset-prefix" as const, confidence, examples: [`${token}.v0.alert`], agree: 3, of: 3, sharedWith });
const projects = [
  { id: "label:kinetic", label: "kinetic", isLabel: true },
  { id: "creator:0x532c4f00b047", label: "0x532c4f00b047", isLabel: false, inferred: guess("Lookout", "lookout") },
  // Same text as a real label elsewhere: kept apart with a wallet suffix (design/10 Collisions).
  { id: "creator:0xea30aa00bb2c", label: "0xea30aa00bb2c", isLabel: false, inferred: guess("Kinetic", "kinetic") },
  { id: "creator:0x11112222", label: "0x11112222", isLabel: false, inferred: guess("Weak", "weak", 0, 0.4) },
  { id: "creator:0x99998888", label: "0x99998888", isLabel: false },
];
const names = decodeNames(projects);
const node = (id: string, kind: "project" | "dataset", label: string, project = id): GraphNode => ({ id, kind, label, project, live: 1, archetype: "unclear", flags: 0 });

describe("Decode project names (T34, design/10)", () => {
  it("names labels as labels, a confident guess as inferred, and the rest by wallet", () => {
    expect(names.get("label:kinetic")).toMatchObject({ kind: "label", text: "kinetic" });
    expect(names.get("creator:0x532c4f00b047")).toMatchObject({ kind: "inferred", text: "Lookout", suffix: null, key: "0x532c4f00b047" });
    expect(names.get("creator:0x11112222")?.kind).toBe("wallet");
    expect(names.get("creator:0x99998888")?.kind).toBe("wallet");
  });

  it("gives a guess that equals a real label a wallet suffix", () => {
    expect(names.get("creator:0xea30aa00bb2c")).toMatchObject({ kind: "inferred", text: "Kinetic", suffix: "0xea30…" });
  });

  it("marks inferred hubs on the map, with no wallet suffix even on a clash (A37), and leaves the rest as they were", () => {
    const out = namedNodes([node("creator:0x532c4f00b047", "project", "0x532c4f…"), node("creator:0xea30aa00bb2c", "project", "0xea30aa…"), node("label:kinetic", "project", "kinetic"), node("lookout.v0.alert", "dataset", "lookout.v0.alert", "creator:0x532c4f00b047")], projects);
    expect(out.map((n) => [n.label, n.inferred ?? false])).toEqual([["Lookout", true], ["Kinetic", true], ["kinetic", false], ["lookout.v0.alert", false]]);
  });

  it("writes text-only mentions with the ≈, never bare", () => {
    expect(decodeText(names, "creator:0x532c4f00b047", "x")).toBe("≈ Lookout");
    expect(decodeText(names, "label:kinetic", "x")).toBe("kinetic");
    expect(decodeText(names, "nope", "fallback")).toBe("fallback");
  });
});

describe("universe map label fallbacks (A40)", () => {
  const uuid = "7a001269-ebe0-4a8f-9916-47fe190671b5";
  const wallet = "0x532c4f00000000000000000000000000000b047";
  const weak = guess("Lookout", "lookout", 0, 0.4);
  const strong = guess("Lookout", "lookout", 0, 0.5);
  const cases = [
    { label: "kinetic-v2", isLabel: true, inferred: strong, text: "kinetic-v2", marked: false },
    { label: uuid, isLabel: true, inferred: strong, text: "Lookout", marked: true },
    { label: uuid, isLabel: true, inferred: weak, text: "Lookout", marked: true },
    { label: wallet, isLabel: false, inferred: weak, text: "Lookout", marked: true },
    { label: uuid, isLabel: true, text: "7a00…71b5", marked: false },
    { label: wallet, isLabel: false, text: "0x53…b047", marked: false },
    { label: "abcdeffedcba", isLabel: true, text: "abcd…dcba", marked: false },
    { label: "0x123456", isLabel: true, text: "0x1…3456", marked: false },
    { label: uuid, isLabel: true, inferred: guess(wallet, "raw-id"), text: "7a00…71b5", marked: false },
  ];

  it.each(cases)("uses $text for $label, with inferred marker $marked", ({ label, isLabel, inferred, text, marked }) => {
    const id = `${isLabel ? "label" : "creator"}:${label}`;
    const [hub] = namedNodes([node(id, "project", label)], [{ id, label, isLabel, ...(inferred && { inferred }) }]);
    expect(hub).toMatchObject({ id, project: id, label: text });
    expect(!!hub?.inferred).toBe(marked);
  });

  it("only shows weak guesses on the map", () => {
    const id = `label:${uuid}`;
    const project = { id, label: uuid, isLabel: true, inferred: weak };
    expect(decodeNames([project]).get(id)).toMatchObject({ kind: "label", text: uuid });
    expect(namedNodes([node(id, "project", uuid)], [project])[0]).toMatchObject({ label: "Lookout", inferred: true });
  });

  it("shortens project keys when attribution metadata is unavailable", () => {
    const nodes = [node(`label:${uuid}`, "project", uuid), node(`creator:${wallet}`, "project", "0x532c4f…"), node("legacy", "project", uuid)];
    expect(namedNodes(nodes, []).map((hub) => hub.label)).toEqual(["7a00…71b5", "0x53…b047", "7a00…71b5"]);
  });
});

describe("mapProjects (A34 Part A)", () => {
  const ds = (id: string) => [{ id }] as never;
  const ps = projects.map((p) => ({ id: p.id, refs: 0, datasets: ds(`${p.id}/d`) }));
  it("keeps labels and inferred names by default, hides bare and weakly named wallets that link to nothing", () => {
    expect([...mapProjects(ps, new Set(), names, false)]).toEqual(["label:kinetic", "creator:0x532c4f00b047", "creator:0xea30aa00bb2c"]);
  });
  it("keeps a linked wallet, and every wallet when Unlabelled wallets is on", () => {
    expect(mapProjects(ps, new Set(["creator:0x99998888/d"]), names, false).has("creator:0x99998888")).toBe(true);
    expect(mapProjects(ps, new Set(), names, true).size).toBe(ps.length);
  });
});

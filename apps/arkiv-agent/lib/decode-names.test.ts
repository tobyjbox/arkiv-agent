import type { GraphNode } from "@arkiv-agent/decode";
import { describe, expect, it } from "vitest";
import { decodeNames, decodeText, namedNodes } from "./decode-names";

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

  it("marks inferred hubs on the map and leaves datasets and other hubs as they were", () => {
    const out = namedNodes([node("creator:0x532c4f00b047", "project", "0x532c4f…"), node("creator:0xea30aa00bb2c", "project", "0xea30aa…"), node("label:kinetic", "project", "kinetic"), node("lookout.v0.alert", "dataset", "lookout.v0.alert", "creator:0x532c4f00b047")], names);
    expect(out.map((n) => [n.label, n.inferred ?? false])).toEqual([["Lookout", true], ["Kinetic · 0xea30…", true], ["kinetic", false], ["lookout.v0.alert", false]]);
  });

  it("writes text-only mentions with the ≈, never bare", () => {
    expect(decodeText(names, "creator:0x532c4f00b047", "x")).toBe("≈ Lookout");
    expect(decodeText(names, "label:kinetic", "x")).toBe("kinetic");
    expect(decodeText(names, "nope", "fallback")).toBe("fallback");
  });
});

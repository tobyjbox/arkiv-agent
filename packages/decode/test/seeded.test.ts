import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withNetwork } from "@arkiv-agent/db";
import type { Dataset } from "@arkiv-agent/catalogue";
import { describe, expect, it } from "vitest";
import { assembleDecode } from "../src/assemble.ts";
import { edgeLookupKeys, loadSeededInput, type ProfileRefs, type SeededDataset, tallyProfileEdges, type TargetInfo } from "../src/seeded.ts";

const key = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
const OWNER = "0x00000000000000000000000000000000000000aa";
const profile = (over: Partial<ProfileRefs> = {}): ProfileRefs => ({ owners: [OWNER], fields: {}, refs: {}, refCandidates: {}, ...over });

describe("tallyProfileEdges (seeded record links from the profile's samples)", () => {
  const found = new Map<string, TargetInfo>([
    [key(1), { schemaSig: "kind:str,name:str", owner: OWNER }],
    [key(2), { schemaSig: "kind:str,name:str", owner: OWNER }],
    [key(3), { schemaSig: "code:str", owner: "0xbb" }],
  ]);
  const datasetOf = (sig: string) => ({ "kind:str,name:str": "contracts", "code:str": "sources" })[sig] ?? null;

  it("splits a key attribute's references across target datasets by its looked-up targets, as a sample", () => {
    const edges = tallyProfileEdges([{ datasetId: "matches", profile: profile({ refs: { contract: { references: 1_000, targets: [key(1), key(2), key(3), key(9)] } } }) }], found, datasetOf);
    expect(edges).toEqual([
      { from: "matches", to: "contracts", attr: "contract", isImplicit: false, count: 500, broken: 0, crossWallet: 0, sample: 4 },
      { from: "matches", to: "sources", attr: "contract", isImplicit: false, count: 250, broken: 0, crossWallet: 250, sample: 4 },
      // A target the node doesn't have: broken, outside the catalogue (seeded records never expire).
      { from: "matches", to: null, attr: "contract", isImplicit: false, count: 250, broken: 250, crossWallet: 0, sample: 4 },
    ]);
  });

  it("takes a key-shaped text attribute as a link only when some sampled values are records", () => {
    const edges = tallyProfileEdges([{ datasetId: "matches", profile: profile({
      fields: { ref: { present: 600 }, hash: { present: 900 } },
      refCandidates: { ref: [key(1), key(8)], hash: [key(7), key(8)] },
    }) }], found, datasetOf);
    expect(edges).toEqual([{ from: "matches", to: "contracts", attr: "ref", isImplicit: true, count: 300, broken: 0, crossWallet: 0, sample: 2 }]);
  });

  it("asks the node only for keys the profile sampled, each once and lowercase", () => {
    expect(edgeLookupKeys([{ profile: profile({ refs: { a: { references: 2, targets: [key(1), key(1).toUpperCase().replace("0X", "0x")] } }, refCandidates: { b: [key(2)] } }) }]))
      .toEqual([key(1), key(2)]);
  });

  it("is null on a network without a seed profile (T06)", () => {
    process.env.ARKIV_SEED_DIR = mkdtempSync(join(tmpdir(), "arkiv-agent-no-seed-"));
    try {
      expect(withNetwork("sorbet", () => loadSeededInput())).toBeNull();
    } finally {
      delete process.env.ARKIV_SEED_DIR;
    }
  });
});

describe("assembleDecode with seeded input (genesis-seeded networks)", () => {
  const dataset = (id: string, label: string, fields: string[], over: Partial<Dataset> = {}): Dataset => ({
    id, name: id, nameSource: "discriminator", discriminator: { name: "kind", value: id }, shape: null, unqueryable: null,
    project: { label, method: "label", labelAttr: "app", isPrefix: false, confidence: 0.9, conflictWallets: null },
    schema: fields.map((name) => ({ name, type: "str", presence: 1, examples: [] })),
    liveCount: 1, writers: 1, ownership: "app", medianLifetimeBlocks: 900, firstWriteBlock: 10, lastWriteBlock: 50, writes24h: 0, hourly24h: [],
    contentTypes: [], medianPayloadBytes: null, isLoadGenerator: false, soleOwner: null, ...over,
  });
  const seededSet = (id: string, live: number): SeededDataset => ({
    ...dataset(id, "sourcify", ["kind", "name"], { liveCount: live, medianLifetimeBlocks: null, firstWriteBlock: 0, lastWriteBlock: 0, soleOwner: OWNER }),
    examples: [key(1), key(2)],
  });
  const load = dataset("baseload", "load", ["x"], { isLoadGenerator: true, liveCount: 60 });
  const written = dataset("notes", "notes", ["text"]);
  const d = assembleDecode({
    datasets: [load, written], membersById: new Map(), indexedBlock: 1_882_000, resolve: () => null,
    seeded: {
      datasets: [seededSet("contracts", 9_000_000), seededSet("compilations", 6_700_000)], traced: true,
      edges: [{ from: "compilations", to: "contracts", attr: "contract", isImplicit: false, count: 6_000_000, broken: 0, crossWallet: 0, sample: 200 }],
    },
  });

  it("leaves the load generator out, as the catalogue does by default (QA T04 U1)", () => {
    expect(d.nodes.filter((n) => n.kind === "project").map((n) => n.id).sort()).toEqual(["label:notes", "label:sourcify"]);
    expect(d.nodes.some((n) => n.id === "baseload")).toBe(false);
  });

  it("marks seeded datasets and their project, at block 0, and leaves written ones unmarked", () => {
    const byId = new Map(d.nodes.map((n) => [n.id, n]));
    expect(byId.get("contracts")).toMatchObject({ seeded: true, lastWriteBlock: 0, live: 9_000_000 });
    expect(byId.get("label:sourcify")).toMatchObject({ seeded: true, live: 15_700_000 });
    expect(byId.get("notes")?.seeded).toBeUndefined();
    expect(byId.get("label:notes")?.seeded).toBeUndefined();
  });

  it("draws the sampled link and says so, with the seeded traits and one owner", () => {
    expect(d.links).toContainEqual({ source: "compilations", target: "contracts", kind: "ref", count: 6_000_000, broken: 0 });
    expect(d.seeded).toEqual({ datasets: 2, traced: true, sampledRefs: true, examples: { contracts: [key(1), key(2)], compilations: [key(1), key(2)] } });
    const sourcify = d.projects.find((p) => p.id === "label:sourcify")!;
    expect(sourcify.traits).toEqual(["Seeded at genesis", "Records never expire", "One owner", "Relational: about 6,000,000 links between records, from a sample"]);
    expect(sourcify.writers).toBe(1);
  });

  it("changes nothing without seeded input: load generators stay out and no seeded field", () => {
    const plain = assembleDecode({ datasets: [load, dataset("orders", "shop", ["price"])], membersById: new Map(), indexedBlock: 5, resolve: () => null });
    expect(plain.nodes.map((n) => n.id).sort()).toEqual(["label:shop", "orders"]);
    expect(plain.seeded).toBeUndefined();
    expect(plain.nodes.some((n) => "seeded" in n)).toBe(false);
  });
});

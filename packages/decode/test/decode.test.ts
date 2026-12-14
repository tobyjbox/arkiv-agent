import type { Dataset, Member } from "@arkiv-agent/catalogue";
import { describe, expect, it } from "vitest";
import { assembleDecode } from "../src/assemble.ts";
import { inferLinks, type Target } from "../src/links.ts";
import { conventions, sharedBuilders, sharedShapes } from "../src/patterns.ts";
import { isSealed, privacyFlags } from "../src/privacy.ts";
import { archetypeLabel, classifyPurpose } from "../src/purpose.ts";
import { groupWriters } from "../src/writers.ts";

const key = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
const member = (n: number, owner: string, attrs: Record<string, [Member["attrs"] extends ReadonlyMap<string, infer A> ? A extends { type: infer T } ? T : never : never, string]>, status: Member["status"] = "live"): Member => ({
  key: key(n), owner, status, createdAtBlock: 1, updatedAtBlock: 1, expiresAt: 100, contentType: null, payloadBytes: null,
  attrs: new Map(Object.entries(attrs).map(([name, [type, value]]) => [name, { type, value }])),
});

describe("inferLinks", () => {
  const members = new Map<string, Member[]>([
    ["orders", [member(1, "0xa", { customer: ["key", key(10)] }), member(2, "0xa", { customer: ["key", key(11)] }), member(3, "0xa", { customer: ["key", key(99)], note: ["str", key(10)], hash: ["bytes32", key(500)] })]],
    ["customers", [member(10, "0xb", {}), member(11, "0xb", {}, "expired")]],
  ]);
  const known = new Map<string, Target>([[key(10), { datasetId: "customers", owner: "0xb", isLive: true }], [key(11), { datasetId: "customers", owner: "0xb", isLive: false }]]);
  const edges = inferLinks(members, (k) => known.get(k) ?? null);
  const find = (attr: string, to: string | null) => edges.find((e) => e.attr === attr && e.to === to);

  it("groups key attributes by target dataset and counts broken and cross-wallet links", () => {
    expect(find("customer", "customers")).toMatchObject({ count: 2, broken: 1, crossWallet: 2, isImplicit: false });
  });
  it("counts a key that leads nowhere as a broken link outside the catalogue", () => {
    expect(find("customer", null)).toMatchObject({ count: 1, broken: 1 });
  });
  it("takes key-shaped text as a link only when the key exists", () => {
    expect(find("note", "customers")).toMatchObject({ count: 1, isImplicit: true });
    expect(edges.some((e) => e.attr === "hash")).toBe(false);
  });
});

describe("classifyPurpose", () => {
  it("labels the finance domain plainly \"Finance\" (A26)", () => {
    expect(archetypeLabel("finance")).toBe("Finance");
  });
  it("picks the archetype most words point at, with the evidence", () => {
    const p = classifyPurpose(["example_marketplace", "listing", "sellerAddr", "price", "orders"]);
    expect(p.archetype).toBe("marketplace");
    expect(p.evidence).toEqual(expect.arrayContaining(["listing", "seller", "price", "order"]));
  });
  it("says unclear on one matching word", () => {
    expect(classifyPurpose(["price", "foo_id"]).archetype).toBe("unclear");
  });
  // A25: data for quotes, swaps or settlement is finance. This case used to be a market-data project's
  // vocabulary with its `kind` values (execution, quotecheck) typed in by hand. The catalogue never passes
  // them: `arkiv.schema` takes the one discriminator slot, so live data stayed Unclear while this passed
  // (classification-enhance ASSESSMENT §1). It now tests only the word list; the real path is pinned in
  // classification-fixtures.test.ts.
  it("counts execution and venue as finance words when they reach the classifier (A25)", () => {
    const p = classifyPurpose(["venues-log", "execution", "kind", "t"]);
    expect(p.archetype).toBe("finance");
    expect(p.evidence).toEqual(["execution", "venue"]);
  });
  it("leaves a market-data log Unclear on the vocabulary Decode actually builds for it", () => {
    expect(classifyPurpose(["harbor-venues.log", "arkiv.schema", "content_type", "kind", "t", "version"])).toMatchObject({ archetype: "unclear", evidence: ["venue"] });
  });
  it("reads quotes, swaps and settlement as finance even with price, bid and offer present", () => {
    const p = classifyPurpose(["rfq.quotes", "swapId", "settlementTx", "price", "bid", "offer", "seller"]);
    expect(p.archetype).toBe("finance");
    expect(p.runnerUp).toBe("marketplace");
  });
  it("keeps a shop a marketplace: price and offer alone don't make it finance", () => {
    expect(classifyPurpose(["shop.listing", "sellerAddr", "buyer", "price", "offer", "cart"]).archetype).toBe("marketplace");
  });
});

describe("privacyFlags", () => {
  it("flags by attribute name, and wallets by a person's role", () => {
    const flags = privacyFlags([{ name: "patient_phone", type: "str" }, { name: "rider", type: "addr" }, { name: "gh7", type: "str" }, { name: "count", type: "i32" }]);
    expect(flags.map((f) => f.category).sort()).toEqual(["contact", "location", "person", "personal wallet"]);
  });
  it("does not flag a word inside another word", () => {
    expect(privacyFlags([{ name: "company", type: "str" }, { name: "plate", type: "str" }])).toEqual([]);
  });
  it("knows sealed content types", () => {
    expect(isSealed(["application/vnd.arkiv.encrypted.v1"])).toBe(true);
    expect(isSealed(["application/json"])).toBe(false);
    expect(isSealed([])).toBe(false);
  });
});

describe("patterns", () => {
  const f = (name: string, type = "str") => ({ name, type });
  const datasets = [
    { id: "d1", project: "label:a", fields: [f("v", "i32"), f("kind"), f("at", "u64")], writers: ["0x1"] },
    { id: "d2", project: "label:b", fields: [f("v", "i32"), f("kind"), f("at", "u64")], writers: ["0x1", "0x2"] },
    { id: "d3", project: "label:c", fields: [f("v", "u64"), f("random_*")], writers: ["0x3"] },
  ];
  it("ranks shared attribute names and reports type conflicts", () => {
    const v = conventions(datasets).find((c) => c.name === "v");
    expect(v).toMatchObject({ projects: 3, types: [{ type: "i32", projects: 2 }, { type: "u64", projects: 1 }] });
  });
  it("finds the same shape under two projects", () => {
    expect(sharedShapes(datasets)).toEqual([{ fields: ["at:u64", "kind:str", "v:i32"], projects: ["label:a", "label:b"], datasets: ["d1", "d2"] }]);
  });
  it("pairs projects that share a wallet", () => {
    expect(sharedBuilders(datasets)).toEqual({ pairs: [{ a: "label:a", b: "label:b", wallets: 1 }], wallets: 1 });
  });

  it("groups creator wallets and schema prefixes, counting each label and dataset once", () => {
    const groups = groupWriters([
      { id: "d1", project: "label:a", schema: "battle-arena.panel", creators: ["0xAb", "0xab"] },
      { id: "d2", project: "label:a", schema: "Battle-Arena.scorecard", creators: ["0xab"] },
      { id: "d3", project: "label:b", schema: "battle-arena.scorecard", creators: ["0xab", "0xcd"] },
      { id: "d4", project: "label:b", schema: "other.scorecard", creators: ["0xab"] },
      { id: "d5", project: "label:c", schema: "scorecard", creators: ["0xab"] },
    ]);
    expect(groups[0]).toEqual({ writer: "0xab", namespace: "battle-arena", projects: [{ id: "label:a", datasets: ["d1", "d2"] }, { id: "label:b", datasets: ["d3"] }] });
    expect(groups.slice(1).map((group) => [group.writer, group.namespace])).toEqual([["0xab", null], ["0xcd", "battle-arena"], ["0xab", "other"]]);
  });
});

describe("assembleDecode", () => {
  const dataset = (id: string, label: string, fields: string[], isLoadGenerator = false): Dataset => ({
    id, name: id, nameSource: "discriminator", discriminator: { name: "kind", value: id }, shape: null, unqueryable: null,
    project: { label, method: "label", labelAttr: "app", isPrefix: false, confidence: 0.9, conflictWallets: null },
    schema: fields.map((name) => ({ name, type: name === "buyer" ? "key" : "str", presence: 1, examples: [] })),
    liveCount: 1, writers: 1, ownership: "app", medianLifetimeBlocks: 100, firstWriteBlock: 1, lastWriteBlock: 1, writes24h: 0, hourly24h: [],
    contentTypes: [], medianPayloadBytes: null, isLoadGenerator, soleOwner: null,
  });
  const membersById = new Map([["orders", [member(1, "0xa", { buyer: ["key", key(2)] })]], ["buyers", [member(2, "0xb", {})]], ["noise", [member(3, "0xl", {})]]]);
  const d = assembleDecode({
    datasets: [dataset("orders", "shop", ["price", "seller", "buyer"]), dataset("buyers", "crm", ["email"]), dataset("noise", "load", ["x"], true)],
    membersById, indexedBlock: 5,
    resolve: (k) => (k === key(2) ? { datasetId: "buyers", owner: "0xb", isLive: true } : null),
  });
  it("leaves load generators out and counts a link between projects", () => {
    expect(d.summary).toMatchObject({ projects: 2, datasets: 2, refs: 1, resolved: 1, broken: 0, crossProject: 1, flaggedDatasets: 1 });
  });
  it("draws projects, datasets and the link for the graph", () => {
    expect(d.nodes.map((n) => n.id).sort()).toEqual(["buyers", "label:crm", "label:shop", "orders"]);
    expect(d.links).toContainEqual({ source: "orders", target: "buyers", kind: "ref", count: 1, broken: 0 });
  });
  it("groups transferred records under the creator and uses only declared schemas as namespaces", () => {
    const d = assembleDecode({
      datasets: [{ ...dataset("orders", "shop", ["buyer"]), discriminator: { name: "arkiv.schema", value: "shop.orders" } },
        { ...dataset("buyers", "crm", ["email"]), discriminator: { name: "kind", value: "crm.buyers" } }],
      membersById: new Map([["orders", [{ ...member(1, "0xnew", {}), creator: "0xoriginal" }]], ["buyers", [member(2, "0xother", {})]]]),
      indexedBlock: 5, resolve: () => null,
    });
    expect(d.writerGroups).toEqual([
      { writer: "0xother", namespace: null, projects: [{ id: "label:crm", datasets: ["buyers"] }] },
      { writer: "0xoriginal", namespace: "shop", projects: [{ id: "label:shop", datasets: ["orders"] }] },
    ]);
  });
  it("carries each dataset's latest recorded write and the latest across its project", () => {
    const result = assembleDecode({
      datasets: [
        { ...dataset("orders", "shop", []), lastWriteBlock: 20 },
        { ...dataset("returns", "shop", []), lastWriteBlock: 35 },
        { ...dataset("archive", "crm", []), lastWriteBlock: 7 },
        { ...dataset("noise", "shop", [], true), lastWriteBlock: 50 },
      ],
      membersById: new Map(), indexedBlock: 50, resolve: () => null,
    });
    expect(Object.fromEntries(result.nodes.map((n) => [n.id, n.lastWriteBlock]))).toEqual({
      "label:shop": 35, "label:crm": 7, orders: 20, returns: 35, archive: 7,
    });
  });
  it("carries a project's inferred name: wallets (T34) and unreadable labels (A34); none where the catalogue set none", () => {
    const inferred = { name: "Lookout", token: "lookout", from: "dataset-prefix" as const, confidence: 0.85, examples: ["lookout.alert"], agree: 2, of: 2, sharedWith: 0 };
    const wallet = (id: string) => ({ ...dataset(id, "0xabc", ["x"]), project: { ...dataset(id, "0xabc", []).project, method: "creator" as const, inferred } });
    const labelled = { ...dataset("feed", "news", ["y"]), project: { ...dataset("feed", "news", []).project } };
    const hex = { ...dataset("hexfeed", "0x5f3a9c11d2", ["z"]), project: { ...dataset("hexfeed", "0x5f3a9c11d2", []).project, inferred } };
    const r = assembleDecode({ datasets: [wallet("lookout.alert"), wallet("lookout.feed"), labelled, hex], membersById: new Map(), indexedBlock: 1, resolve: () => null });
    expect(r.projects.find((p) => p.id === "creator:0xabc")?.inferred).toEqual(inferred);
    expect(r.projects.find((p) => p.id === "label:news")).not.toHaveProperty("inferred");
    expect(r.projects.find((p) => p.id === "label:0x5f3a9c11d2")?.inferred).toEqual(inferred);
  });
});

describe("purpose of a verified-contract registry (QA T04 U3)", () => {
  it("reads Sourcify's kinds and fields as a registry, not Unclear", () => {
    const vocabulary = ["sourcify", "verified_contract", "compilation", "code", "sourcefile", "blob", "abihash", "address", "compilationref", "compiler", "contentencoding", "hash", "kind", "part", "projectid"];
    expect(classifyPurpose(vocabulary)).toMatchObject({ archetype: "registry", evidence: ["compilation", "verified"] });
  });
});

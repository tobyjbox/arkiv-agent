// S1a (classification-enhance): today's classification of the sanitised reference cases, through the real
// catalogue grouping and assembleDecode rather than hand-picked vocabularies. These pin the baseline so S1
// changes no behaviour; S3 adds its own expectations from each fixture's `expected` next to them.
import { describe, expect, it } from "vitest";
import { ARCHETYPES } from "../src/purpose.ts";
import { decodeOf, expand, type Fixture, fixtureFiles, fixtureText, projectFor, readFixture, wallet } from "./fixtures/classification/load.ts";

const files = fixtureFiles();
const fixtures = files.map((f) => ({ file: f, fx: readFixture(f) }));
const byId = new Map(fixtures.map(({ fx }) => [fx.id, fx]));
const fixture = (id: string): Fixture => byId.get(id)!;

describe("classification fixtures: shape and split", () => {
  it("has the ten S1a cases, ids matching their file names", () => {
    expect(files.map((f) => f.replace(/\.json$/, ""))).toEqual(fixtures.map(({ fx }) => fx.id));
    expect(fixtures.map(({ fx }) => fx.id).sort()).toEqual([
      "commodity-auctions", "creator-unrelated-apps", "market-data-renamed", "market-data-single-kind", "market-data-truncated",
      "market-data-venues", "mev-receipts", "price-betting", "trading-calls", "venue-booking-negative",
    ]);
  });
  it("keeps the evaluation cases out of the tuning set", () => {
    const evaluation = fixtures.filter(({ fx }) => fx.set === "evaluation").map(({ fx }) => fx.id).sort();
    expect(evaluation).toEqual(["mev-receipts", "price-betting"]);
    expect(fixtures.every(({ fx }) => fx.set === "tuning" || fx.set === "evaluation")).toBe(true);
  });
  it("expects only known categories (plus the approved new betting category)", () => {
    const known = new Set([...Object.keys(ARCHETYPES), "unclear", "betting"]);
    for (const { fx } of fixtures) for (const p of fx.projects) {
      expect(known.has(p.expected.archetype), `${fx.id}: ${p.expected.archetype}`).toBe(true);
      for (const a of [...(p.expected.acceptable ?? []), ...(p.expected.mustNot ?? [])]) expect(known.has(a), `${fx.id}: ${a}`).toBe(true);
      expect(p.expected.mustNot ?? []).not.toContain(p.expected.archetype);
    }
  });
});

describe("classification fixtures: sanitised", () => {
  // The reference projects' real names and namespaces (assignment, Reference cases) must never be in a fixture.
  const REAL = /\b(canton|fairtown|kallr|strike|bynomo|darktrace|tradecraft|cantex|temple)\b/i;
  it.each(files)("%s has no real names, no real wallets, only ASCII", (file) => {
    const text = fixtureText(file);
    expect(text).not.toMatch(REAL);
    expect(text).toMatch(/^[\x20-\x7e\n]*$/);
    // Wallet-shaped literals are only allowed in the synthetic range the loader writes.
    for (const m of text.matchAll(/0x[0-9a-f]{40}\b/gi)) expect(m[0]).toMatch(/^0x0{30,}f1[0-9a-f]{3}$/i);
  });
  it("expands to synthetic wallets and keys only", () => {
    for (const { fx } of fixtures) for (const m of expand(fx).all) {
      expect(m.owner).toMatch(/^0x0{30,}f1[0-9a-f]{3}$/);
      expect(m.key).toMatch(/^0x0+[0-9a-f]{1,12}$/);
    }
    expect(wallet(1)).toBe("0x00000000000000000000000000000000000f1001");
  });
});

describe("classification fixtures: inputs", () => {
  it("keeps the market-data kinds under arkiv.schema, so the catalogue's one discriminator hides them", () => {
    const { current } = expand(fixture("market-data-venues"));
    const d = decodeOf(current);
    expect(d.projects).toHaveLength(1);
    expect(d.projects[0]!.datasets.map((x) => x.name)).toEqual(["harbor-venues.log"]);
    expect(new Set(current.map((m) => m.attrs.get("kind")?.value))).toEqual(new Set(["execution", "quotecheck"]));
  });
  it("cuts previews at 256 bytes like the indexer, keeping keys before the cut only", () => {
    const { previews } = expand(fixture("market-data-truncated"));
    const cut = [...new Set(previews.values())] as string[];
    expect(cut).toHaveLength(2);
    for (const p of cut) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(256);
    expect(cut.some((p) => p.includes("columns"))).toBe(false);
    expect(cut.some((p) => p.includes("gap_bp_limit") || p.includes("min_pool_usd"))).toBe(false);
    const full = [...new Set(expand(fixture("market-data-venues")).previews.values())].join("\n");
    for (const k of ["edge_net_bps", "sizes_usd", "min_pool_usd", "gap_bp_limit"]) expect(full).toContain(k);
  });
  it("puts expired records from before the window in history, outside what Decode sees", () => {
    const l = expand(fixture("commodity-auctions"));
    const schemas = (ms: typeof l.history) => [...new Set(ms.map((m) => m.attrs.get("arkiv.schema")!.value))].sort();
    expect(schemas(l.history)).toEqual(["fairmart.v1.bid", "fairmart.v1.capacity", "fairmart.v1.lot", "fairmart.v1.signal"]);
    expect(schemas(l.current)).toEqual(["fairmart.v1.price", "fairmart.v1.reputation"]);
  });
  it("keeps one project entry per owner when ownership moved (identity is not changed by the creator)", () => {
    const l = expand(fixture("trading-calls"));
    const d = decodeOf(l.current);
    expect(d.projects.map((p) => p.label).sort()).toEqual([wallet(20), wallet(21), wallet(22)].sort());
    expect(l.current.filter((m) => m.owner !== wallet(20)).every((m) => m.creator === wallet(20))).toBe(true);
  });
});

describe("classification baseline (classifyPurpose through assembleDecode): pinned", () => {
  for (const { fx } of fixtures) {
    for (const p of fx.projects) {
      it(`${fx.id} ${JSON.stringify(p.match)} → ${p.baseline.archetype} [${p.baseline.evidence.join(", ")}]`, () => {
        const project = projectFor(decodeOf(expand(fx).current).projects, p.match);
        expect(project, "project entry").toBeDefined();
        expect(project!.purpose.archetype).toBe(p.baseline.archetype);
        expect(project!.purpose.evidence).toEqual(p.baseline.evidence);
      });
    }
  }
  it("reproduces the observed failures the enhancement targets", () => {
    const purpose = (id: string, match: Fixture["projects"][number]["match"]) => projectFor(decodeOf(expand(fixture(id)).current).projects, match)!.purpose;
    // Market data: Unclear on the lone word "venue", although its kind values and payloads say finance.
    expect(purpose("market-data-venues", { owner: 1 })).toMatchObject({ archetype: "unclear", evidence: ["venue"] });
    // Commodity auctions: Finance only because finance sorts before marketplace on a two-word tie.
    expect(purpose("commodity-auctions", { owner: 10 })).toMatchObject({ archetype: "finance", runnerUp: "marketplace" });
    // Trading calls: the creator's entry reads as AI agents ("call", "caller"), its trades as Finance.
    expect(purpose("trading-calls", { owner: 20 }).archetype).toBe("agents");
    expect(purpose("trading-calls", { owner: 21 }).archetype).toBe("finance");
    // Betting rounds: Finance only through the generic words asset and price.
    expect(purpose("price-betting", { owner: 50 }).evidence).toEqual(["asset", "price"]);
  });
  it("gives the same result whatever the record order", () => {
    for (const { fx } of fixtures) {
      const { current } = expand(fx);
      const forward = decodeOf(current).projects.map((p) => [p.id, p.purpose]);
      const reversed = decodeOf([...current].reverse()).projects.map((p) => [p.id, p.purpose]);
      expect(new Map(reversed as [string, unknown][])).toEqual(new Map(forward as [string, unknown][]));
    }
  });
});

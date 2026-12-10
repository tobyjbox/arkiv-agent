import { mkdirSync, mkdtempSync } from "node:fs";
import { seededContracts } from "@arkiv-agent/catalogue";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openSqlite } from "@arkiv-agent/db";
import { describe, expect, it } from "vitest";
import { createFacetWriter, FACET_INDEX_SQL } from "../src/seed/facets.ts";
import { createProfiler, DISTINCT_CAP, RESERVOIR, type SeedRecord } from "../src/seed/profile.ts";
import { canonical, toSeedRecord } from "../src/seed/read.ts";
import { contractPartitions, MAX_SPLIT, restoreProfilers, SEEDED } from "../src/seed/run.ts";

const key = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
const record = (n: number, attrs: SeedRecord["attrs"], payloadBytes: number | null = 10): SeedRecord => ({ key: key(n), owner: "0xowner", payloadBytes, attrs });

describe("seed profiler", () => {
  it("counts records per schema and keeps exact value counts under the cap", () => {
    const p = createProfiler();
    for (let i = 0; i < 30; i++) p.add(record(i, [{ name: "kind", type: "str", value: "compilation" }, { name: "optimizer", type: "str", value: i % 3 ? "true" : "false" }]));
    p.add(record(99, [{ name: "kind", type: "str", value: "blob" }]));
    const [compilation, blob] = p.result();
    expect(compilation).toMatchObject({ records: 30, owners: ["0xowner"], examples: [key(0), key(1), key(2)] });
    expect(compilation!.fields.optimizer).toEqual({ type: "str", present: 30, distinct: { value: 2, exact: true }, top: { value: [["true", 20], ["false", 10]], exact: true } });
    expect(blob!.records).toBe(1);
    expect(compilation!.payloadBytes).toEqual({ total: 300, median: { value: 10, exact: true } });
  });

  it("switches a high-cardinality field to a tagged sample", () => {
    const p = createProfiler();
    const n = DISTINCT_CAP + RESERVOIR + 500;
    for (let i = 0; i < n; i++) p.add(record(i, [{ name: "matchid", type: "u64", value: String(i) }], i));
    const [d] = p.result();
    expect(d!.fields.matchid!.present).toBe(n);
    expect(d!.fields.matchid!.distinct).toEqual({ value: DISTINCT_CAP + 1, exact: false });
    expect(d!.fields.matchid!.top).toMatchObject({ exact: false, sample: RESERVOIR });
    expect(d!.payloadBytes!.median).toMatchObject({ exact: false, sample: RESERVOIR });
    expect(d!.payloadBytes!.total).toBe((n * (n - 1)) / 2);
  });

  it("counts key references exactly and samples their targets; keeps key-shaped hashes as candidates", () => {
    const p = createProfiler();
    for (let i = 0; i < 10; i++) p.add(record(i, [{ name: "compilationref", type: "key", value: key(1000 + (i % 2)) }, { name: "abihash", type: "bytes32", value: key(2000 + i) }]));
    const [d] = p.result();
    expect(d!.refs.compilationref).toEqual({ references: 10, distinctTargets: { value: 2, exact: true }, targets: [key(1000), key(1001)] });
    expect(d!.refCandidates.abihash).toHaveLength(10);
  });
});

describe("seed reader and facets", () => {
  it("turns node rows into canonical records", () => {
    expect(canonical(12n)).toBe("12");
    expect(canonical("0xABcd")).toBe("0xabcd");
    expect(toSeedRecord({ key: "0xAA", owner: "0xBB", payload: "0x0102", attributes: [{ name: "chainid", type: "u64", value: 1n }] }))
      .toEqual({ key: "0xaa", owner: "0xbb", payloadBytes: 2, attrs: [{ name: "chainid", type: "u64", value: "1" }] });
  });

  it("writes one compact row per record with dictionary-coded text", () => {
    const db = openSqlite(join(mkdtempSync(join(tmpdir(), "arkiv-agent-seed-")), "seed.db"));
    const { write } = createFacetWriter(db);
    write([record(1, [{ name: "kind", type: "str", value: "verified_contract" }, { name: "chainid", type: "u64", value: "1" }, { name: "address", type: "addr", value: "0x24e05664f488a8e1ba9586ede8529f9738e61013" }]),
      record(2, [{ name: "kind", type: "str", value: "verified_contract" }])]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM SeedFacet").get()).toEqual({ n: 2 });
    expect(db.prepare("SELECT text FROM SeedDict").all()).toEqual([{ text: "verified_contract" }]);
    expect(db.prepare("SELECT chainid, hex(address) AS a FROM SeedFacet WHERE chainid IS NOT NULL").get()).toEqual({ chainid: 1, a: "24E05664F488A8E1BA9586EDE8529F9738E61013" });
  });
});

describe("seed run state", () => {
  it("restores every saved profiler on resume, including kinds already finished", () => {
    const blob = createProfiler(1);
    for (let i = 0; i < 10; i++) blob.add(record(i, [{ name: "kind", type: "str", value: "blob" }], i));
    const restored = restoreProfilers(JSON.parse(JSON.stringify({ blob: blob.snapshot() })));
    expect([...restored.keys()]).toEqual(["blob"]);
    expect(restored.get("blob")!.result()).toEqual(blob.result());
  });

  it("resumes a profiler from its snapshot with the same result as one pass", () => {
    const rows = Array.from({ length: 3_500 }, (_, i) => record(i, [{ name: "kind", type: "str", value: "code" }, { name: "size", type: "i32", value: String(i % 1_700) }], i));
    const once = createProfiler();
    rows.forEach((r) => once.add(r));
    const first = createProfiler();
    rows.slice(0, 1_234).forEach((r) => first.add(r));
    const resumed = createProfiler(1, JSON.parse(JSON.stringify(first.snapshot())));
    rows.slice(1_234).forEach((r) => resumed.add(r));
    expect(resumed.result()).toEqual(once.result());
  });

  it("splits contracts by the most common compiler versions plus a catch-all within the node's predicate limit", () => {
    const versions = Array.from({ length: 70 }, (_, i) => `0.8.${i}`);
    const parts = contractPartitions(versions);
    expect(parts).toHaveLength(MAX_SPLIT + 1);
    expect(parts[0]!.query).toContain("compilerversion = str('0.8.0')");
    const rest = parts.at(-1)!;
    expect(rest.id).toBe("verified_contract#rest");
    expect(rest.query.match(/ = /g)).toHaveLength(MAX_SPLIT + 2);
    expect(contractPartitions([])).toEqual([{ id: "verified_contract", kind: "verified_contract", query: `${SEEDED} AND kind = str('verified_contract')` }]);
  });
});

describe("verified-contract browser", () => {
  it("filters seeded contracts by chain, compiler and name, newest verified first", () => {
    const dir = mkdtempSync(join(tmpdir(), "arkiv-agent-seed-dir-"));
    process.env.ARKIV_SEED_DIR = dir;
    mkdirSync(join(dir, "sorbet"));
    const db = openSqlite(join(dir, "sorbet", "seed-facets.db"));
    const { write } = createFacetWriter(db);
    const c = (n: number, name: string, chain: string, compiler: string) => record(n, [{ name: "kind", type: "str", value: "verified_contract" }, { name: "name", type: "str", value: name }, { name: "chainid", type: "u64", value: chain }, { name: "compilerversion", type: "str", value: compiler }, { name: "verifiedat", type: "u64", value: String(1_000 + n) }]);
    write([c(1, "Deposit", "1", "0.4.16"), c(2, "Deposit", "1", "0.8.30"), c(3, "Token", "10", "0.8.30"), record(4, [{ name: "kind", type: "str", value: "code" }])]);
    db.exec(FACET_INDEX_SQL);
    db.close();
    const names = (f: Parameters<typeof seededContracts>[1]) => seededContracts("sorbet", f)!.rows.map((r) => `${r.name}@${r.chainid}#${r.compilerversion}`);
    expect(names({})).toEqual(["Token@10#0.8.30", "Deposit@1#0.8.30", "Deposit@1#0.4.16"]);
    expect(names({ name: "Deposit", compiler: "0.8.30" })).toEqual(["Deposit@1#0.8.30"]);
    expect(names({ chainid: 10 })).toEqual(["Token@10#0.8.30"]);
    expect(names({ name: "Nope" })).toEqual([]);
    expect(seededContracts("tiramisu")).toBeNull();
    delete process.env.ARKIV_SEED_DIR;
  });
});

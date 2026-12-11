import { describe, expect, it } from "vitest";
import { datasetId, groupKey } from "../src/infer.ts";
import { type SeedProfileFile, seedDatasetIdOf, seedDatasetIds, seedDatasets, withSeeded } from "../src/seed.ts";
import type { Dataset } from "../src/types.ts";

const field = (type: string, top: [string, number][], present: number, exact = true) =>
  ({ type, present, distinct: { value: top.length, exact }, top: exact ? { value: top, exact: true as const } : { value: top, exact: false as const, sample: 2_000 } });
const part = (kind: string, records: number, extra: SeedProfileFile["datasets"][number]["fields"] = {}): SeedProfileFile["datasets"][number] => ({
  kind, schemaSig: `kind:str,${Object.keys(extra).join(",")}`, records, owners: ["0xseed"],
  fields: { kind: field("str", [[kind, records]], records), ...extra },
  refs: {}, refCandidates: {}, payloadBytes: null, examples: [], sampleKeys: [], resolvedRefs: {}, payloadSample: { median: 4_100, mean: 5_000, sample: 100 },
});
const file: SeedProfileFile = {
  version: 1, network: "sorbet", block: "1882445", generatedAt: "2026-12-10T20:00:00Z", run: { seconds: 1, pages: 1, partitions: 1, readers: 1 },
  datasets: [part("verified_contract", 9_000, { chainid: field("u64", [["1", 9_000]], 9_000) }), part("verified_contract", 1_000), part("code", 500)],
};

describe("seed datasets", () => {
  it("groups profile schemas like indexed records, with exact counts and a sampled payload median", () => {
    const ds = seedDatasets(file);
    expect(ds.map((d) => [d.name, d.liveCount])).toEqual([["verified_contract", 10_000], ["code", 500]]);
    const contract = ds[0]!;
    const attrs = new Map([["kind", { type: "str" as const, value: "verified_contract" }]]);
    expect(contract.id).toBe(datasetId(groupKey(attrs, "0xseed").key));
    expect(contract.seeded).toEqual({ block: 1_882_445, records: 10_000, medianPayloadBytes: { value: 4_100, exact: false, sample: 100 }, profiledAt: "2026-12-10T20:00:00Z" });
    expect(contract.schema.find((f) => f.name === "chainid")).toMatchObject({ presence: 0.9, examples: ["1"] });
    expect(contract).toMatchObject({ writers: 1, soleOwner: "0xseed", medianLifetimeBlocks: null, writes24h: 0, isLoadGenerator: false });
  });

  it("adds the seeded count to an indexed dataset with the same grouping and keeps its activity", () => {
    const [code] = seedDatasets({ ...file, datasets: [part("code", 500)] });
    const indexed = { ...code!, liveCount: 7, writes24h: 3, seeded: undefined } as unknown as Dataset;
    delete (indexed as { seeded?: unknown }).seeded;
    const [merged] = withSeeded([indexed], [code!]);
    expect(merged).toMatchObject({ liveCount: 507, writes24h: 3, seeded: { records: 500 } });
  });

  it("places each profile entry by its own kind when two kinds share a schema (QA T04 sample bug)", () => {
    const code = part("code", 500);
    const sourcefile = part("sourcefile", 200);
    expect(code.schemaSig).toBe(sourcefile.schemaSig);
    const [codeId, sourceId] = seedDatasets({ ...file, datasets: [code, sourcefile] }).map((d) => d.id);
    expect(seedDatasetIdOf(code)).toBe(codeId);
    expect(seedDatasetIdOf(sourcefile)).toBe(sourceId);
    expect(codeId).not.toBe(sourceId);
    // The schema map can't tell them apart; that's why per-entry work uses seedDatasetIdOf.
    expect(seedDatasetIds({ ...file, datasets: [code, sourcefile] }).get(code.schemaSig)).toBe(sourceId);
  });
});

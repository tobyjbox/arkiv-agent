// Seed profiles (T06, docs/sorbet-size-spike.md option D): what a genesis-seeded network's records add
// up to, made once by the seed profiler (packages/indexer/src/seed) and loaded here, so the catalogue can
// list datasets whose records are not in the index. Every figure says if it is exact or from a sample
// (design/11-sorbet-summary.md, "Exact and sampled figures").
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { activeNetwork, seedDir } from "@arkiv-agent/db";
import { type Attr, classifyOwnership, confidenceOf, datasetId, datasetName, groupKey } from "./infer.ts";
import type { AttrType, Dataset, SchemaField } from "./types.ts";

type NetworkId = ReturnType<typeof activeNetwork>;

export type Figure<T> = { value: T; exact: true } | { value: T; exact: false; sample: number };

export type FieldProfile = {
  type: string;
  /** Records that carry the field (exact). */
  present: number;
  /** Distinct values: exact up to the cap, else at least the cap. */
  distinct: { value: number; exact: boolean };
  /** Most frequent values with their counts, most frequent first. */
  top: Figure<[string, number][]>;
};

/** One schema's records, as one profiler pass sees them. */
export type DatasetProfile = {
  schemaSig: string;
  records: number;
  owners: string[];
  fields: Record<string, FieldProfile>;
  /** `key` attributes: references (exact) and a sample of distinct targets. */
  refs: Record<string, { references: number; distinctTargets: { value: number; exact: boolean }; targets: string[] }>;
  /** Key-shaped `bytes32`/`str` values kept to test whether such an attribute is a reference at all. */
  refCandidates: Record<string, string[]>;
  /** Total is exact; the median is exact only when every size fit the reservoir. */
  payloadBytes: { total: number; median: Figure<number> } | null;
  examples: string[];
  /** A uniform sample of record keys (up to 200), for sampled figures read from the node after the pass. */
  sampleKeys: string[];
};

/** The profile file (`seed-profile.json`). */
export type SeedProfileFile = {
  version: 1; network: NetworkId; block: string; generatedAt: string;
  run: { seconds: number; pages: number; partitions: number; readers: number };
  /** Set on a preview snapshot of a run still going: records read so far of the live total (every figure is partial). */
  partial?: { done: number; total: number | null };
  datasets: (DatasetProfile & {
    kind: string;
    /** Kind each sampled reference target resolves to (`(none)`: no such record): `{ attr: { kind: n } }`. */
    resolvedRefs: Record<string, Record<string, number>>;
    /** Payload bytes of sampled keys, read from the node after the pass (the run reads no payloads). */
    payloadSample: { median: number; mean: number; sample: number } | null;
  })[];
  /**
   * Record-link edges between seeded datasets, tallied from the sampled targets after the pass (T11's
   * `tallyProfileEdges`, decode's `RefEdge` shape). Absent when the run didn't trace links.
   */
  edges?: { from: string; to: string | null; attr: string; isImplicit: boolean; count: number; broken: number; crossWallet: number; sample?: number }[];
};

/** What a dataset's seeded part adds, on `Dataset.seeded`. Record counts are exact. */
export type SeededFigures = {
  /** Block the profile was read at. */
  block: number;
  records: number;
  /** Median payload: sampled (`sample` records) unless the profile read every payload. */
  medianPayloadBytes: Figure<number> | null;
  profiledAt: string;
};

const EXAMPLES = 3;
const EXAMPLE_CHARS = 80;
const ATTR_TYPES: ReadonlySet<string> = new Set(["bool", "i32", "u64", "u256", "dec", "bytes32", "str", "addr", "key"]);
const cache = new Map<NetworkId, { mtimeMs: number; file: SeedProfileFile } | null>();

/**
 * The network's seed profile, or null when it has none (not genesis-seeded, or not profiled yet).
 * Read once and again only when the file changes. The one accessor the app uses (T06, T12).
 */
export function loadSeedProfile(network: NetworkId): SeedProfileFile | null {
  const path = join(seedDir(network), "seed-profile.json");
  if (!existsSync(path)) { cache.set(network, null); return null; }
  const mtimeMs = statSync(path).mtimeMs;
  const hit = cache.get(network);
  if (hit && hit.mtimeMs === mtimeMs) return hit.file;
  const file = JSON.parse(readFileSync(path, "utf8")) as SeedProfileFile;
  if (file.version !== 1 || file.network !== network) throw new Error(`${path}: not a version 1 seed profile for ${network}`);
  cache.set(network, { mtimeMs, file });
  return file;
}

/** A profile schema's catalogue grouping: only label and discriminator values matter, so its most common values stand for them. */
function groupOf(d: SeedProfileFile["datasets"][number]) {
  const attrs = new Map<string, Attr>(Object.entries(d.fields).flatMap(([name, f]) => (ATTR_TYPES.has(f.type) ? [[name, { type: f.type as AttrType, value: f.top.value[0]?.[0] ?? "" }] as const] : [])));
  return groupKey(attrs, d.owners[0] ?? "0x");
}

/** Which catalogue dataset one profile entry belongs to. */
export const seedDatasetIdOf = (d: SeedProfileFile["datasets"][number]) => datasetId(groupOf(d).key);

/**
 * Which catalogue dataset each profile schema (`schemaSig`) belongs to. Two kinds can share a schema
 * (Sorbet's `code` and `sourcefile`), and then the last entry wins: use `seedDatasetIdOf` for anything
 * per entry, such as its examples.
 */
export const seedDatasetIds = (file: SeedProfileFile) => new Map(file.datasets.map((d) => [d.schemaSig, seedDatasetIdOf(d)]));

/** The seed profile's datasets, grouped the way the catalogue groups indexed records (same ids). */
export function seedDatasets(file: SeedProfileFile): Dataset[] {
  const block = Number(file.block);
  const groups = new Map<string, { g: ReturnType<typeof groupKey>; parts: SeedProfileFile["datasets"] }>();
  for (const d of file.datasets) {
    const g = groupOf(d);
    (groups.get(g.key) ?? groups.set(g.key, { g, parts: [] }).get(g.key)!).parts.push(d);
  }
  return [...groups.values()].map(({ g, parts }) => {
    const records = parts.reduce((n, d) => n + d.records, 0);
    const owners = new Set(parts.flatMap((d) => d.owners));
    const schema = schemaOf(parts, records);
    const medianPayloadBytes = payloadMedian(parts);
    return {
      id: datasetId(g.key), name: datasetName(g.discriminator, schema.map((f) => f.name)), nameSource: g.discriminator ? "discriminator" : "schema",
      discriminator: g.discriminator, shape: null, unqueryable: null,
      project: { ...g.project, confidence: confidenceOf(g.project.method, 1), conflictWallets: null },
      schema, liveCount: records, writers: owners.size, ownership: classifyOwnership(owners.size === 1 ? [records] : [...owners].map(() => records / owners.size)),
      medianLifetimeBlocks: null, firstWriteBlock: 0, lastWriteBlock: 0, writes24h: 0, hourly24h: new Array<number>(24).fill(0),
      contentTypes: [], medianPayloadBytes: medianPayloadBytes?.value ?? null, isLoadGenerator: false,
      soleOwner: owners.size === 1 ? [...owners][0]! : null,
      seeded: { block, records, medianPayloadBytes, profiledAt: file.generatedAt },
    } satisfies Dataset;
  });
}

function schemaOf(parts: SeedProfileFile["datasets"], records: number): SchemaField[] {
  const fields = new Map<string, { type: AttrType; present: number; examples: string[] }>();
  for (const d of parts) {
    for (const [name, f] of Object.entries(d.fields)) {
      if (!ATTR_TYPES.has(f.type)) continue;
      const e = fields.get(name) ?? fields.set(name, { type: f.type as AttrType, present: 0, examples: [] }).get(name)!;
      e.present += f.present;
      for (const [v] of f.top.value) if (e.examples.length < EXAMPLES && !e.examples.includes(v)) e.examples.push(v.length > EXAMPLE_CHARS ? `${v.slice(0, EXAMPLE_CHARS)}…` : v);
    }
  }
  return [...fields].map(([name, f]): SchemaField => ({ name, type: f.type, presence: f.present / records, examples: f.examples }))
    .sort((a, b) => b.presence - a.presence || a.name.localeCompare(b.name));
}

/** The largest part's median: exact when the profile read every payload, else the sampled one. */
function payloadMedian(parts: SeedProfileFile["datasets"]): Figure<number> | null {
  const d = [...parts].sort((a, b) => b.records - a.records)[0];
  if (!d) return null;
  if (d.payloadBytes) return d.payloadBytes.median;
  return d.payloadSample ? { value: d.payloadSample.median, exact: false, sample: d.payloadSample.sample } : null;
}

/**
 * Adds seeded datasets to indexed ones: a seeded dataset that the index also has (records written after
 * genesis with the same grouping) keeps the indexed activity and gains the seeded count.
 */
export function withSeeded(datasets: Dataset[], seeded: readonly Dataset[]): Dataset[] {
  const byId = new Map(datasets.map((d) => [d.id, d]));
  for (const s of seeded) {
    const d = byId.get(s.id);
    if (!d) { datasets.push(s); continue; }
    d.liveCount += s.liveCount;
    if (s.seeded) d.seeded = s.seeded;
    for (const f of s.schema) if (!d.schema.some((x) => x.name === f.name)) d.schema.push({ ...f, presence: (f.presence * s.liveCount) / d.liveCount });
  }
  return datasets;
}

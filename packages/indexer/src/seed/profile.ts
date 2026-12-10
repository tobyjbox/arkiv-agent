// Seed profile (docs/sorbet-size-spike.md, option D): what the catalogue and Decode need about a
// genesis-seeded dataset, without keeping its records. One pass over the records; every figure says
// whether it is exact or from a sample (design/11-sorbet-summary.md, "Exact and sampled figures").

/** A record as the profiler sees it: canonical attribute text (decimal numbers, lowercase hex). */
export type SeedRecord = { key: string; owner: string; payloadBytes: number | null; attrs: readonly { name: string; type: string; value: string }[] };

import type { DatasetProfile, FieldProfile } from "@arkiv-agent/catalogue";

export type { DatasetProfile, FieldProfile, Figure } from "@arkiv-agent/catalogue";

export const DISTINCT_CAP = 1_000;
export const RESERVOIR = 2_000;
const TOP = 20;
const CANDIDATES = 50;
const KEY_RE = /^0x[0-9a-f]{64}$/;

type FieldAcc = { type: string; present: number; counts: Map<string, number> | null; distinctAtCap: number; reservoir: string[] };
type RefAcc = { references: number; targets: Set<string>; overflow: boolean };
type DatasetAcc = { records: number; owners: Set<string>; fields: Map<string, FieldAcc>; refs: Map<string, RefAcc>; candidates: Map<string, Set<string>>; sizes: number[]; sizeTotal: number; examples: string[]; keys: string[] };

/** Reservoir sampling (algorithm R) with a seeded generator, so a profile run is reproducible. */
function rng(seed: number) {
  let s = seed >>> 0;
  const next = () => ((s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0) / 2 ** 32);
  return Object.assign(next, { state: () => s, set: (v: number) => { s = v >>> 0; } });
}

/** A profiler's whole state as plain JSON, so a long run can stop and resume (`createProfiler(seed, snapshot)`). */
export type ProfilerSnapshot = { rng: number; sets: [string, unknown][] };

export function createProfiler(seed = 1, from?: ProfilerSnapshot) {
  const random = rng(seed);
  const sets = new Map<string, DatasetAcc>();
  if (from) {
    random.set(from.rng);
    for (const [sig, raw] of from.sets) {
      const d = raw as { records: number; owners: string[]; fields: [string, FieldAcc & { counts: [string, number][] | null }][]; refs: [string, { references: number; targets: string[]; overflow: boolean }][]; candidates: [string, string[]][]; sizes: number[]; sizeTotal: number; examples: string[]; keys?: string[] };
      sets.set(sig, {
        records: d.records, owners: new Set(d.owners), sizes: d.sizes, sizeTotal: d.sizeTotal, examples: d.examples, keys: d.keys ?? [],
        fields: new Map(d.fields.map(([n, f]) => [n, { ...f, counts: f.counts ? new Map(f.counts) : null }])),
        refs: new Map(d.refs.map(([n, r]) => [n, { ...r, targets: new Set(r.targets) }])),
        candidates: new Map(d.candidates.map(([n, c]) => [n, new Set(c)])),
      });
    }
  }
  const keep = <T>(pool: T[], seen: number, item: T) => {
    if (pool.length < RESERVOIR) pool.push(item);
    else { const j = Math.floor(random() * seen); if (j < RESERVOIR) pool[j] = item; }
  };

  function add(r: SeedRecord) {
    const sig = r.attrs.map((a) => `${a.name}:${a.type}`).sort().join(",");
    const d = sets.get(sig) ?? sets.set(sig, { records: 0, owners: new Set(), fields: new Map(), refs: new Map(), candidates: new Map(), sizes: [], sizeTotal: 0, examples: [], keys: [] }).get(sig)!;
    d.records++;
    d.owners.add(r.owner.toLowerCase());
    if (d.examples.length < 3) d.examples.push(r.key);
    keep(d.keys, d.records, r.key);
    if (r.payloadBytes !== null) { d.sizeTotal += r.payloadBytes; keep(d.sizes, d.records, r.payloadBytes); }
    for (const a of r.attrs) {
      const f = d.fields.get(a.name) ?? d.fields.set(a.name, { type: a.type, present: 0, counts: new Map(), distinctAtCap: 0, reservoir: [] }).get(a.name)!;
      f.present++;
      keep(f.reservoir, f.present, a.value);
      if (f.counts) {
        f.counts.set(a.value, (f.counts.get(a.value) ?? 0) + 1);
        if (f.counts.size > DISTINCT_CAP) { f.distinctAtCap = f.counts.size; f.counts = null; }
      }
      if (a.type === "key") {
        const ref = d.refs.get(a.name) ?? d.refs.set(a.name, { references: 0, targets: new Set(), overflow: false }).get(a.name)!;
        ref.references++;
        if (ref.targets.size < RESERVOIR || ref.targets.has(a.value)) ref.targets.add(a.value);
        else ref.overflow = true;
      } else if ((a.type === "bytes32" || a.type === "str") && KEY_RE.test(a.value) && a.value !== r.key.toLowerCase()) {
        const c = d.candidates.get(a.name) ?? d.candidates.set(a.name, new Set()).get(a.name)!;
        if (c.size < CANDIDATES) c.add(a.value);
      }
    }
  }

  const topOf = (pairs: Iterable<[string, number]>) => [...pairs].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, TOP);

  function field(f: FieldAcc): FieldProfile {
    if (f.counts) return { type: f.type, present: f.present, distinct: { value: f.counts.size, exact: true }, top: { value: topOf(f.counts), exact: true } };
    const sample = new Map<string, number>();
    for (const v of f.reservoir) sample.set(v, (sample.get(v) ?? 0) + 1);
    return { type: f.type, present: f.present, distinct: { value: f.distinctAtCap, exact: false }, top: { value: topOf(sample), exact: false, sample: f.reservoir.length } };
  }

  function result(): DatasetProfile[] {
    return [...sets].map(([schemaSig, d]) => {
      const sorted = [...d.sizes].sort((a, b) => a - b);
      const median = sorted.length ? sorted[Math.floor(sorted.length / 2)]! : 0;
      const sizeExact = sorted.length === d.records;
      return {
        schemaSig, records: d.records, owners: [...d.owners],
        fields: Object.fromEntries([...d.fields].map(([n, f]) => [n, field(f)])),
        refs: Object.fromEntries([...d.refs].map(([n, r]) => [n, { references: r.references, distinctTargets: { value: r.targets.size, exact: !r.overflow }, targets: [...r.targets].slice(0, 200) }])),
        refCandidates: Object.fromEntries([...d.candidates].map(([n, s]) => [n, [...s]])),
        payloadBytes: sorted.length ? { total: d.sizeTotal, median: sizeExact ? { value: median, exact: true } : { value: median, exact: false, sample: sorted.length } } : null,
        examples: d.examples, sampleKeys: d.keys.slice(0, 200),
      };
    });
  }

  function snapshot(): ProfilerSnapshot {
    return {
      rng: random.state(),
      sets: [...sets].map(([sig, d]) => [sig, {
        records: d.records, owners: [...d.owners], sizes: d.sizes, sizeTotal: d.sizeTotal, examples: d.examples, keys: d.keys,
        fields: [...d.fields].map(([n, f]) => [n, { ...f, counts: f.counts ? [...f.counts] : null }]),
        refs: [...d.refs].map(([n, r]) => [n, { ...r, targets: [...r.targets] }]),
        candidates: [...d.candidates].map(([n, c]) => [n, [...c]]),
      }]),
    };
  }

  return { add, result, snapshot };
}

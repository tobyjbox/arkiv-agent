// Decode on a genesis-seeded network (Sorbet, design/11): the seeded datasets come from the seed profile
// (T05/T06) instead of indexed records, so their record links are tallied from the profile's sampled
// targets, looked up on the node, instead of from members.
import { type Dataset, loadCatalogue, loadSeedProfile, seedDatasetIdOf } from "@arkiv-agent/catalogue";
import { activeNetwork } from "@arkiv-agent/db";
import type { RefEdge } from "./types.ts";

/** A seeded dataset in the catalogue's shape (T06 builds these from the profile), with a few example record keys. */
export type SeededDataset = Dataset & { examples: readonly string[] };

/**
 * What `assembleDecode` adds on a genesis-seeded network. `traced` is false when the profile holds no
 * reference data at all, so the map says links aren't traced instead of claiming zero.
 */
export type SeededInput = { datasets: readonly SeededDataset[]; edges: readonly RefEdge[]; traced: boolean };

/**
 * The active network's seeded datasets (as the catalogue lists them, seeded and written counts together)
 * with example keys from the seed profile, and the edges the seed run tallied (T06). Null without a profile.
 */
export function loadSeededInput(): SeededInput | null {
  const profile = loadSeedProfile(activeNetwork());
  if (!profile) return null;
  // Per profile entry, not per schema: two kinds can share a schema (QA T04: a `code` record in the sourcefile sample).
  const examples = new Map<string, string[]>();
  for (const d of profile.datasets) {
    const id = seedDatasetIdOf(d);
    (examples.get(id) ?? examples.set(id, []).get(id)!).push(...d.examples, ...d.sampleKeys.slice(0, 10));
  }
  const datasets = loadCatalogue().datasets.filter((d) => d.seeded).map((d) => ({ ...d, examples: [...new Set(examples.get(d.id) ?? [])] }));
  return { datasets, edges: profile.edges ?? [], traced: profile.edges !== undefined };
}

/** The parts of a T05 `DatasetProfile` the edge tally reads (structural, so decode needn't import the indexer). */
export type ProfileRefs = {
  owners: readonly string[];
  fields: Readonly<Record<string, { present: number }>>;
  refs: Readonly<Record<string, { references: number; targets: readonly string[] }>>;
  refCandidates: Readonly<Record<string, readonly string[]>>;
};

/** A looked-up record: the schema signature that places it in a dataset, and its owner. */
export type TargetInfo = { schemaSig: string; owner: string };

/** Every key the tally needs looked up on the node: each `key` attribute's sampled targets and each key-shaped candidate. */
export function edgeLookupKeys(profiles: readonly { profile: ProfileRefs }[]): string[] {
  const keys = new Set<string>();
  for (const { profile } of profiles) {
    for (const r of Object.values(profile.refs)) for (const t of r.targets) keys.add(t.toLowerCase());
    for (const c of Object.values(profile.refCandidates)) for (const v of c) keys.add(v.toLowerCase());
  }
  return [...keys];
}

/**
 * Record-link edges for seeded datasets, estimated from samples (every edge carries `sample`):
 * - a `key` attribute's references are split across target datasets in proportion to its looked-up
 *   distinct targets; a target the node doesn't have makes the reference broken (seeded records never expire);
 * - a key-shaped `str`/`bytes32` attribute is a link only when some of its sampled values are records on
 *   the node; then the records carrying it are split the same way, and unknown values are left out as
 *   plain hashes (as `inferLinks` does).
 * `found` holds the looked-up keys (lowercase) that exist; `datasetOf` maps a schema signature to a dataset id.
 */
export function tallyProfileEdges(profiles: readonly { datasetId: string; profile: ProfileRefs }[], found: ReadonlyMap<string, TargetInfo>, datasetOf: (schemaSig: string) => string | null): RefEdge[] {
  const edges: RefEdge[] = [];
  const split = (from: string, attr: string, total: number, values: readonly string[], owners: ReadonlySet<string>, isImplicit: boolean) => {
    const groups = new Map<string | null, { hits: number; missing: number; cross: number }>();
    for (const v of values) {
      const info = found.get(v.toLowerCase());
      if (!info && isImplicit) continue;
      const to = info ? datasetOf(info.schemaSig) : null;
      const g = groups.get(to) ?? groups.set(to, { hits: 0, missing: 0, cross: 0 }).get(to)!;
      g.hits++;
      if (!info) g.missing++;
      else if (!owners.has(info.owner.toLowerCase())) g.cross++;
    }
    for (const [to, g] of groups) {
      if (isImplicit && to === null) continue;
      const share = (n: number) => Math.round((total * n) / values.length);
      edges.push({ from, to, attr, isImplicit, count: share(g.hits), broken: share(g.missing), crossWallet: share(g.cross), sample: values.length });
    }
  };
  for (const { datasetId, profile } of profiles) {
    const owners = new Set(profile.owners.map((o) => o.toLowerCase()));
    for (const [attr, r] of Object.entries(profile.refs)) if (r.targets.length) split(datasetId, attr, r.references, r.targets, owners, false);
    for (const [attr, values] of Object.entries(profile.refCandidates)) {
      if (!values.length || attr in profile.refs || !values.some((v) => found.has(v.toLowerCase()))) continue;
      split(datasetId, attr, profile.fields[attr]?.present ?? 0, values, owners, true);
    }
  }
  return edges.filter((e) => e.count > 0).sort((a, b) => b.count - a.count);
}

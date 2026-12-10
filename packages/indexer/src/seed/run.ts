// The full seed profile of a genesis-seeded network (docs/sorbet-size-spike.md, D + E): every seeded
// record read once, at one pinned block, by parallel readers over equality-only partitions. The run
// saves its whole state every few seconds, so it can stop and resume; output is a profile JSON file and
// a facet SQLite file in an output directory (never `data/`: the operator moves them into place).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type AnyArkivClient, entityCount, getEntityRow, type Hex, type NetworkId } from "@arkiv-agent/core";
import { openSqlite } from "@arkiv-agent/db";
import { createFacetWriter, FACET_INDEX_SQL } from "./facets.ts";
import type { SeedProfileFile } from "@arkiv-agent/catalogue";
import { createProfiler, type ProfilerSnapshot } from "./profile.ts";

export type { SeedProfileFile };
import { readPartition } from "./read.ts";
import { tallySeedEdges } from "./targets.ts";

export const SEEDED = "$createdAt = u64(0)";
export const PROFILE_FILE = "seed-profile.json";
export const FACET_FILE = "seed-facets.db";
const STATE_FILE = "seed-run-state.json";
/** Small progress file the app reads while a run is going (`seedSummary`): `SeedRunProgress`. */
export const PROGRESS_FILE = "seed-run-progress.json";
export type SeedRunProgress = { block: string; total: number | null; done: number; pages: number; startedAt: string; updatedAt: string };

export type Partition = { id: string; kind: string; query: string };
type State = {
  /** Live entities at the start (seeded plus the few written ones live then): the import's denominator. */
  total?: number | null;
  block: string; startedAt: string; seconds: number; pages: number;
  partitions: Partition[]; cursors: Record<string, string | null>; done: string[];
  profilers: Record<string, ProfilerSnapshot>; splitDone: boolean;
};

const BASE_KINDS = ["compilation", "sourcefile", "code", "blob"];
/** Sorbet refuses a query with more than 64 predicates (F25). */
export const MAX_SPLIT = 60;
/**
 * `verified_contract` is split by compiler version, the most common first, taken from the finished
 * compilation profile (each contract has the version of its compilation); a catch-all partition takes
 * every other value, so no record is missed whatever the list holds.
 */
export function contractPartitions(byCount: readonly string[]): Partition[] {
  const versions = byCount.slice(0, MAX_SPLIT);
  const q = (v: string) => `compilerversion = str('${v.replace(/'/g, "")}')`;
  const kind = "kind = str('verified_contract')";
  if (!versions.length) return [{ id: "verified_contract", kind: "verified_contract", query: `${SEEDED} AND ${kind}` }];
  return [
    ...versions.map((v, i) => ({ id: `verified_contract#${i}`, kind: "verified_contract", query: `${SEEDED} AND ${kind} AND ${q(v)}` })),
    { id: "verified_contract#rest", kind: "verified_contract", query: `${SEEDED} AND ${kind} AND NOT (${versions.map(q).join(" OR ")})` },
  ];
}

/**
 * Every saved profiler, restored up front: a kind whose partitions all finished before a resume is
 * never read again, and must still be in the profile (the first full Sorbet run lost `blob` this way).
 */
export const restoreProfilers = (saved: Readonly<Record<string, ProfilerSnapshot>>) =>
  new Map(Object.entries(saved).map(([kind, snap]) => [kind, createProfiler(1, snap)]));

export type RunOptions = { readers?: number; log?: (line: object) => void; facetKinds?: readonly string[]; checkpointMs?: number };

export async function runSeedProfile(client: AnyArkivClient, network: NetworkId, outDir: string, { readers = 8, log = () => {}, facetKinds = ["verified_contract"], checkpointMs = 15_000 }: RunOptions = {}): Promise<SeedProfileFile> {
  mkdirSync(outDir, { recursive: true });
  const statePath = join(outDir, STATE_FILE);
  const state: State = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, "utf8"))
    : { block: String((await client.getBlockNumber()) - 10n), startedAt: new Date().toISOString(), seconds: 0, pages: 0, splitDone: false, done: [], cursors: {}, profilers: {},
        partitions: BASE_KINDS.map((k) => ({ id: k, kind: k, query: `${SEEDED} AND kind = str('${k}')` })) };
  const block = BigInt(state.block);
  const profilers = restoreProfilers(state.profilers);
  const profilerOf = (kind: string) => profilers.get(kind) ?? profilers.set(kind, createProfiler(1)).get(kind)!;
  const db = openSqlite(join(outDir, FACET_FILE));
  const facets = createFacetWriter(db);
  const t0 = performance.now(), seconds0 = state.seconds;

  if (state.total === undefined) {
    const n = await entityCount(client);
    state.total = n.ok ? Number(n.value) : null;
  }
  const save = () => {
    state.seconds = seconds0 + (performance.now() - t0) / 1000;
    for (const [kind, p] of profilers) state.profilers[kind] = p.snapshot();
    writeFileSync(`${statePath}.tmp`, JSON.stringify(state));
    renameSync(`${statePath}.tmp`, statePath);
    let done = 0;
    for (const snap of Object.values(state.profilers)) for (const [, d] of snap.sets) done += (d as { records: number }).records;
    const progress: SeedRunProgress = { block: state.block, total: state.total ?? null, done, pages: state.pages, startedAt: state.startedAt, updatedAt: new Date().toISOString() };
    writeFileSync(join(outDir, `${PROGRESS_FILE}.tmp`), JSON.stringify(progress));
    renameSync(join(outDir, `${PROGRESS_FILE}.tmp`), join(outDir, PROGRESS_FILE));
  };
  const timer = setInterval(save, checkpointMs);

  const split = () => {
    if (state.splitDone || !state.done.includes("compilation")) return;
    const counts = new Map<string, number>();
    for (const [, raw] of profilerOf("compilation").snapshot().sets) {
      for (const [name, f] of (raw as { fields: [string, { counts: [string, number][] | null }][] }).fields) {
        if (name === "compilerversion") for (const [v, n] of f.counts ?? []) counts.set(v, (counts.get(v) ?? 0) + n);
      }
    }
    state.partitions.push(...contractPartitions([...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([v]) => v)));
    state.splitDone = true;
    log({ event: "split", partitions: state.partitions.length });
  };

  const claimed = new Set<string>();
  const next = () => state.partitions.find((p) => !state.done.includes(p.id) && !claimed.has(p.id));
  async function worker(n: number) {
    for (;;) {
      split();
      const part = next();
      if (!part) {
        // Wait while the compilation partition (which decides the contract split) is still being read.
        if (!state.splitDone && claimed.size) { await new Promise((r) => setTimeout(r, 2_000)); continue; }
        return;
      }
      claimed.add(part.id);
      for (let attempt = 1; ; attempt++) {
        try {
          if (state.cursors[part.id] === null) break;
          for await (const page of readPartition(client, network, part.query, block, { page: state.cursors[part.id] ?? null })) {
            const p = profilerOf(part.kind);
            for (const r of page.records) p.add(r);
            if (facetKinds.includes(part.kind)) facets.write(page.records);
            state.cursors[part.id] = page.next;
            state.pages++;
          }
          break;
        } catch (cause) {
          log({ event: "retry", reader: n, partition: part.id, attempt, error: String(cause).slice(0, 200) });
          if (attempt >= 8) throw cause;
          await new Promise((r) => setTimeout(r, 2_000 * attempt));
        }
      }
      state.done.push(part.id);
      claimed.delete(part.id);
      log({ event: "done", reader: n, partition: part.id, pages: state.pages, seconds: Math.round(seconds0 + (performance.now() - t0) / 1000) });
    }
  }
  try {
    await Promise.all(Array.from({ length: readers }, (_, i) => worker(i)));
  } finally {
    clearInterval(timer);
    save();
  }
  db.exec(FACET_INDEX_SQL);
  db.exec("VACUUM");
  db.close();

  const file = await finishProfile(client, network, profilers, { block: state.block, seconds: state.seconds, pages: state.pages, partitions: state.partitions.length, readers }, { log });
  writeFileSync(join(outDir, PROFILE_FILE), JSON.stringify(file));
  return file;
}

export type FinishOptions = { log?: (line: object) => void; refTargets?: number; payloadKeys?: number };

/**
 * The profile file from finished (or, for a preview, partial) profilers: after the pass it reads what
 * reference targets point at, payload sizes of a key sample (all tagged sampled) and the record-link edges.
 */
export async function finishProfile(client: AnyArkivClient, network: NetworkId, profilers: ReadonlyMap<string, ReturnType<typeof createProfiler>>,
  run: SeedProfileFile["run"] & { block: string }, { log = () => {}, refTargets = 50, payloadKeys = 100 }: FinishOptions = {}): Promise<SeedProfileFile> {
  // After the pass: what reference targets point at, and payload sizes of a key sample (all tagged sampled).
  const kindOf = async (key: string) => {
    const res = await getEntityRow(client, key as Hex);
    if (!res.ok || !res.value) return null;
    return String(res.value.attributes?.find((a) => a.name === "kind")?.value ?? "(no kind)");
  };
  const datasets: SeedProfileFile["datasets"] = [];
  for (const [kind, p] of profilers) {
    for (const d of p.result()) {
      const resolvedRefs: Record<string, Record<string, number>> = {};
      for (const [attr, targets] of [...Object.entries(d.refs).map(([a, r]) => [a, r.targets] as const), ...Object.entries(d.refCandidates)]) {
        const tally: Record<string, number> = {};
        for (const t of targets.slice(0, refTargets)) { const k = (await kindOf(t)) ?? "(none)"; tally[k] = (tally[k] ?? 0) + 1; }
        resolvedRefs[attr] = tally;
      }
      const sizes: number[] = [];
      for (const key of d.sampleKeys.slice(0, payloadKeys)) {
        const res = await getEntityRow(client, key as Hex);
        if (res.ok && res.value?.payload) sizes.push((res.value.payload.length - 2) / 2);
      }
      sizes.sort((a, b) => a - b);
      datasets.push({ ...d, kind, resolvedRefs, payloadSample: sizes.length ? { median: sizes[Math.floor(sizes.length / 2)]!, mean: Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length), sample: sizes.length } : null });
    }
  }
  const { block, ...rest } = run;
  const file: SeedProfileFile = { version: 1, network, block, generatedAt: new Date().toISOString(), run: { ...rest, seconds: Math.round(rest.seconds) }, datasets };
  try {
    file.edges = await tallySeedEdges(client, network, file);
  } catch (cause) {
    log({ event: "edges failed", error: String(cause).slice(0, 200) }); // no edges: Decode says links aren't traced
  }
  return file;
}

// A blind sample of former-Unclear projects (classification-enhance S3b, T09 option c). Run inside a
// classify-bench child's env (DATABASE_URL* pointing at a snapshot copy, never data/). The pool is every
// project S3 leaves Unclear (`fallback: false`), minus handles already judged (`--exclude` files); the
// sample is the first n by a seeded hash. It prints evidence only (terms by source, content types, preview
// coverage), never a classifier's answer, so the projects can be judged before any output is seen.
//   tsx src/blind-sample.ts <network> <n> <out.json> [exclude.json ...]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { loadCatalogue } from "@arkiv-agent/catalogue";
import { decodeAggregates, type DecodeProject, loadNetworkEvidence, loadSeededInput } from "@arkiv-agent/decode";
import { setDefaultNetwork } from "@arkiv-agent/db";
import { evalHandle } from "./classify-bench-eval.ts";
import { benchProjects } from "./classify-bench.ts";

/** blind45 (round 1); later samples pass their own seed in BLIND_SEED (blind3: "classification-enhance/s3b-blind3/2026-12-14"). */
export const SAMPLE_SEED = "classification-enhance/s3b-blind2/2026-12-14";
const seed = () => process.env.BLIND_SEED ?? SAMPLE_SEED;
const order = (id: string) => createHash("sha256").update(`${seed()}|${id}`).digest("hex");

/** Handles named in earlier judged sets (fresh40.json, eval-set*.json): `projects` or `entries`, each with a `handle`. */
export function judgedHandles(files: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const f of files) {
    const j = JSON.parse(readFileSync(f, "utf8")) as { projects?: { handle: string }[]; entries?: { handle: string }[] };
    for (const e of [...(j.projects ?? []), ...(j.entries ?? [])]) out.add(e.handle);
  }
  return out;
}

/** The first `n` pool ids by seeded hash, skipping judged handles. */
export function drawSample(network: string, pool: readonly string[], judged: ReadonlySet<string>, n: number): string[] {
  return pool.filter((id) => !judged.has(evalHandle(network, id))).sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : a.localeCompare(b))).slice(0, n);
}

function main(network: string, n: number, out: string, excludes: string[]) {
  setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
  const catalogue = loadCatalogue();
  const decode = decodeAggregates(undefined, { fallback: false })[0]![1] as { projects: DecodeProject[] };
  const projects = benchProjects(decode.projects, catalogue.datasets, loadSeededInput()?.datasets ?? []);
  const unclear = new Set(decode.projects.filter((p) => p.purpose.archetype === "unclear").map((p) => p.id));
  const pool = projects.filter((p) => unclear.has(p.id) && !p.datasets.every((d) => d.isLoadGenerator)).map((p) => p.id);
  const picked = drawSample(network, pool, judgedHandles(excludes), n);
  const { evidence } = loadNetworkEvidence(undefined, { history: "current" });
  const byId = new Map(projects.map((p) => [p.id, p]));
  const rows = picked.map((id) => {
    const p = byId.get(id)!;
    const e = evidence.get(id);
    const bySource = Map.groupBy(e?.terms ?? [], (t) => t.source);
    return {
      handle: evalHandle(network, id), datasets: p.datasets.length, live: p.live,
      contentTypes: [...new Set(p.datasets.flatMap((d) => d.contentTypes))].sort(),
      previews: e ? `${e.stats.previewsScanned}/${e.stats.previewsRead}` : "0/0",
      terms: Object.fromEntries([...bySource].map(([s, l]) => [s, [...new Set(l.map((t) => t.term))].sort().join(" ")])),
    };
  });
  writeFileSync(out, JSON.stringify({ network, seed: seed(), pool: pool.length, rows }, null, 1));
  console.error(`${network}: pool ${pool.length}, sampled ${rows.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv[2]!, Number(process.argv[3]), process.argv[4]!, process.argv.slice(5));

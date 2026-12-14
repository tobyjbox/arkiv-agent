// T15 fresh blind sample (classification-enhance): like blind-sample.ts, but the pool is EVERY project on
// the network, not only former-Unclear ones. Run with DATABASE_URL* pointing at a snapshot copy, never data/.
// Prints evidence only (terms by source, content types, preview coverage), never a classifier's answer.
//   BLIND_SEED=<seed> tsx src/fresh-sample.ts <network> <n> <out.json> [exclude.json ...]
import { writeFileSync } from "node:fs";
import { loadCatalogue } from "@arkiv-agent/catalogue";
import { decodeAggregates, type DecodeProject, loadNetworkEvidence, loadSeededInput } from "@arkiv-agent/decode";
import { setDefaultNetwork } from "@arkiv-agent/db";
import { drawSample, judgedHandles } from "./blind-sample.ts";
import { evalHandle } from "./classify-bench-eval.ts";
import { benchProjects } from "./classify-bench.ts";

function main(network: string, n: number, out: string, excludes: string[]) {
  if (!process.env.BLIND_SEED) throw new Error("Set BLIND_SEED: each fresh sample records its own seed.");
  setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
  const catalogue = loadCatalogue();
  const decode = decodeAggregates(undefined, { fallback: false })[0]![1] as { projects: DecodeProject[] };
  const projects = benchProjects(decode.projects, catalogue.datasets, loadSeededInput()?.datasets ?? []);
  const pool = projects.map((p) => p.id);
  const picked = drawSample(network, pool, judgedHandles(excludes), n);
  const { evidence } = loadNetworkEvidence(undefined, { history: "current" });
  const byId = new Map(projects.map((p) => [p.id, p]));
  const rows = picked.map((id) => {
    const p = byId.get(id)!;
    const e = evidence.get(id);
    const bySource = Map.groupBy(e?.terms ?? [], (t) => t.source);
    return {
      handle: evalHandle(network, id), datasets: p.datasets.length, live: p.live,
      loadGenerator: p.datasets.every((d) => d.isLoadGenerator),
      contentTypes: [...new Set(p.datasets.flatMap((d) => d.contentTypes))].sort(),
      previews: e ? `${e.stats.previewsScanned}/${e.stats.previewsRead}` : "0/0",
      terms: Object.fromEntries([...bySource].map(([s, l]) => [s, [...new Set(l.map((t) => t.term))].sort().join(" ")])),
    };
  });
  writeFileSync(out, JSON.stringify({ network, seed: process.env.BLIND_SEED, pool: pool.length, rows }, null, 1));
  console.error(`${network}: pool ${pool.length}, sampled ${rows.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv[2]!, Number(process.argv[3]), process.argv[4]!, process.argv.slice(5));

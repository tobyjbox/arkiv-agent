// T02 blind draw: the whole decode map (every project with at least one non-load-generator dataset),
// minus every handle in the parent mission's judged sets; the first n by seeded hash. Prints evidence
// only (as blind-sample.ts does), never a category. DATABASE_URL* must point at a snapshot copy.
//   BLIND_SEED=... tsx t02-draw.ts <network> <n> <out.json outside the repo> <exclude.json ...>
import { writeFileSync } from "node:fs";
import { loadCatalogue } from "../../../packages/catalogue/src/index.ts";
import { setDefaultNetwork } from "../../../packages/db/src/index.ts";
import { decodeAggregates, type DecodeProject, loadNetworkEvidence, loadSeededInput, refreshHistory } from "../../../packages/decode/src/index.ts";
import { drawSample, judgedHandles } from "../../../packages/indexer/src/blind-sample.ts";
import { evalHandle } from "../../../packages/indexer/src/classify-bench-eval.ts";
import { benchProjects } from "../../../packages/indexer/src/classify-bench.ts";

if (!process.env.BLIND_SEED) throw new Error("BLIND_SEED is required");
const [network, n, out, ...excludes] = process.argv.slice(2) as [string, string, string, ...string[]];
setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
const catalogue = loadCatalogue();
refreshHistory();
const decode = decodeAggregates(undefined, { context: false })[0]![1] as { projects: DecodeProject[] };
const projects = benchProjects(decode.projects, catalogue.datasets, loadSeededInput()?.datasets ?? []).filter((p) => p.datasets.some((d) => !d.isLoadGenerator));
const judged = judgedHandles(excludes);
const pool = projects.map((p) => p.id);
const picked = drawSample(network, pool, judged, Number(n));
const { evidence } = loadNetworkEvidence(undefined, { history: "current" });
const byId = new Map(projects.map((p) => [p.id, p]));
const rows = picked.map((id) => {
  const p = byId.get(id)!;
  const e = evidence.get(id);
  const bySource = Map.groupBy(e?.terms ?? [], (t) => t.source);
  return {
    handle: evalHandle(network, id), datasets: p.datasets.length, live: p.live, seeded: p.seeded,
    contentTypes: [...new Set(p.datasets.flatMap((d) => d.contentTypes))].sort(),
    previews: e ? `${e.stats.previewsScanned}/${e.stats.previewsRead}` : "0/0",
    terms: Object.fromEntries([...bySource].map(([s, l]) => [s, [...new Set(l.map((t) => t.term))].sort().join(" ")])),
  };
});
const excluded = pool.filter((id) => judged.has(evalHandle(network, id))).length;
writeFileSync(out, JSON.stringify({ network, seed: process.env.BLIND_SEED, pool: pool.length, excluded, rows }, null, 1));
console.error(`${network}: ${pool.length} projects, ${excluded} already judged, sampled ${rows.length}`);

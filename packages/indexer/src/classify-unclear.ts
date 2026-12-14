// Why projects stay Unclear (classification-enhance S3b, T09 M1). Run inside a classify-bench child's env
// (DATABASE_URL* pointing at a snapshot copy, never data/): buckets every Unclear project by the reason it
// has no decision, and counts the stage-2 terms the vocabulary does not know, by how many Unclear projects
// carry them. Terms are allow-listed structural words (terms.ts), so the report holds no values or ids.
//   tsx src/classify-unclear.ts <network> <out.json>
import { writeFileSync } from "node:fs";
import { contextScores, CONTEXT_VOCABULARY, decodeAggregates, type DecodeProject, loadNetworkEvidence, loadSeededInput, type ProjectEvidence } from "@arkiv-agent/decode";
import { loadCatalogue } from "@arkiv-agent/catalogue";
import { setDefaultNetwork } from "@arkiv-agent/db";
import { benchProjects, type BenchProject } from "./classify-bench.ts";

export const BUCKETS = ["load-or-test only", "no evidence", "no known word", "one word", "weak words only", "conflict", "below threshold"] as const;
export type Bucket = (typeof BUCKETS)[number];

export function bucketOf(p: BenchProject, e: ProjectEvidence | undefined): Bucket {
  if (p.datasets.length > 0 && p.datasets.every((d) => d.isLoadGenerator)) return "load-or-test only";
  if (!e || e.terms.length === 0) return "no evidence";
  const known = e.terms.filter((t) => CONTEXT_VOCABULARY.has(t.term));
  if (!known.length) return "no known word";
  const strong = new Set(known.filter((t) => t.weight !== "weak").map((t) => t.term));
  if (strong.size === 0) return "weak words only";
  if (strong.size === 1) return "one word";
  const [a, b] = contextScores(e);
  if (a && b && a.score < 1.5 * b.score) return "conflict";
  return "below threshold";
}

function main(network: string, out: string) {
  setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
  const catalogue = loadCatalogue();
  const decode = decodeAggregates()[0]![1] as { projects: DecodeProject[] };
  const projects = benchProjects(decode.projects, catalogue.datasets, loadSeededInput()?.datasets ?? []);
  const { evidence } = loadNetworkEvidence(undefined, { history: "current" });
  const purpose = new Map(decode.projects.map((p) => [p.id, p.purpose]));
  const unclear = projects.filter((p) => purpose.get(p.id)?.archetype === "unclear");
  const rows = unclear.map((p) => {
    const e = evidence.get(p.id);
    return {
      id: p.id, live: p.live, datasets: p.datasets.length, bucket: bucketOf(p, e),
      contentTypes: [...new Set(p.datasets.flatMap((d) => d.contentTypes))],
      terms: [...new Set(e?.terms.map((t) => t.term) ?? [])].sort(),
      sources: Object.fromEntries([...Map.groupBy(e?.terms ?? [], (t) => t.source)].map(([s, l]) => [s, l.length])),
      known: [...new Set(e?.terms.filter((t) => CONTEXT_VOCABULARY.has(t.term)).map((t) => t.term) ?? [])].sort(),
      top: contextScores(e ?? { project: p.id, terms: [], stats: { datasets: 0, previewsRead: 0, previewsScanned: 0, historySchemas: 0, relatedProjects: 0 } })
        .slice(0, 3).map((s) => `${s.archetype}:${s.score}`),
    };
  });
  const unknown = new Map<string, number>();
  for (const r of rows) for (const t of r.terms) if (!CONTEXT_VOCABULARY.has(t)) unknown.set(t, (unknown.get(t) ?? 0) + 1);
  const buckets = Object.fromEntries(BUCKETS.map((b) => [b, rows.filter((r) => r.bucket === b).length]));
  writeFileSync(out, JSON.stringify({ network, projects: projects.length, unclear: rows.length, buckets, unknownTerms: [...unknown].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), rows }, null, 1));
  console.error(`${network}: ${rows.length}/${projects.length} unclear`, buckets);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv[2]!, process.argv[3]!);

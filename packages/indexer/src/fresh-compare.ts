// T15 step 2: T14's classifier (default decode, as live) on a snapshot copy, scored against committed
// judgements. Run with DATABASE_URL* pointing at a snapshot copy, never data/.
//   tsx src/fresh-compare.ts <network> <judgements.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import { decodeAggregates, type DecodeProject } from "@arkiv-agent/decode";
import { setDefaultNetwork } from "@arkiv-agent/db";
import { evalHandle } from "./classify-bench-eval.ts";

type Judgement = { handle: string; network: string; expected: string; acceptable: string[] };

function main(network: string, judgementsFile: string, out: string) {
  setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
  const judged = (JSON.parse(readFileSync(judgementsFile, "utf8")) as { projects: Judgement[] }).projects.filter((j) => j.network === network);
  const decode = decodeAggregates()[0]![1] as { projects: DecodeProject[] };
  const byHandle = new Map(decode.projects.map((p) => [evalHandle(network, p.id), p]));
  const rows = judged.map((j) => {
    const p = byHandle.get(j.handle);
    const got = p?.purpose.archetype ?? "missing";
    const verdict = got === j.expected ? "right" : j.acceptable.includes(got) ? "acceptable" : "wrong";
    return { handle: j.handle, expected: j.expected, acceptable: j.acceptable, got, strength: p?.purpose.strength ?? null, alternatives: p?.purpose.alternatives?.map((a) => a.archetype) ?? [], verdict };
  });
  writeFileSync(out, JSON.stringify({ network, rows }, null, 1));
  console.error(`${network}: ${rows.length} judged`);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv[2]!, process.argv[3]!, process.argv[4]!);

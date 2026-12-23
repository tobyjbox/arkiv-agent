// T02 comparison: the production decode (contextual stage on) over a snapshot copy, for the judged handles only.
//   tsx t02-compare.ts <network> <judgements.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import { setDefaultNetwork } from "../../../packages/db/src/index.ts";
import { CLASSIFIER_VERSION, decodeAggregates, type DecodeProject, refreshHistory } from "../../../packages/decode/src/index.ts";
import { evalHandle } from "../../../packages/indexer/src/classify-bench-eval.ts";

const [network, judgements, out] = process.argv.slice(2) as [string, string, string];
setDefaultNetwork(network as Parameters<typeof setDefaultNetwork>[0]);
refreshHistory();
const { projects } = decodeAggregates()[0]![1] as { projects: DecodeProject[] };
const byHandle = new Map(projects.map((p) => [evalHandle(network, p.id), p.purpose]));
const judged = (JSON.parse(readFileSync(judgements, "utf8")) as { projects: { handle: string; network: string }[] }).projects.filter((p) => p.network === network);
const unclear = projects.filter((p) => p.purpose.archetype === "unclear").length;
writeFileSync(out, JSON.stringify({ version: CLASSIFIER_VERSION, projects: projects.length, unclear, rows: judged.map((j) => ({ handle: j.handle, purpose: byHandle.get(j.handle) ?? null })) }, null, 1));

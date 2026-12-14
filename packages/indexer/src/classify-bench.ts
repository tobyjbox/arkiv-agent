// `pnpm bench:classify [--network rabdi,tiramisu,sorbet] [--source-dir data] [--out <dir>] [--candidate baseline|evidence|context] [--keep]
//   [--eval-set <json>|none] [--eval-sample [--eval-include <dataset-name prefixes>]]`
//
// Offline classification benchmark (classification-enhance S1b, brief Phase 5). Per network it copies the
// index with `sqlite3 .backup` (the source opened read-only) into a scratch directory outside the repo,
// then, in a child process of its own so peak memory is per network, runs the production aggregate path
// on the copy and classifies every decode project with a baseline and a candidate classifier. It writes
// JSON and markdown per network and deletes the copies unless --keep. It never writes to the source
// index or the seed profile, and never talks to a node.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type Dataset, loadCatalogue } from "@arkiv-agent/catalogue";
import { costAggregates } from "@arkiv-agent/cost";
import { BOUNDS, CLASSIFIER_VERSION, classifyPurpose, contextClassifier, type DecodeProject, decodeAggregates, HISTORY_TTL_MS, loadNetworkEvidence, loadSeededInput, projectId, type Purpose, refreshHistory } from "@arkiv-agent/decode";
import { openSqlite, readCursor, setDefaultNetwork } from "@arkiv-agent/db";
import { pulseAggregates } from "@arkiv-agent/pulse";
import { EVAL_SIZE, type EvalEntry, evalHandle, evalMarkdown, evalTerms, evaluate, selectEvalSet, wrong } from "./classify-bench-eval.ts";
import { type BenchRow, type NetworkReport, networkMarkdown, type Timings } from "./classify-bench-metrics.ts";

const NETWORKS = ["tiramisu", "rabdi", "sorbet"] as const;
type Network = (typeof NETWORKS)[number];
const DB_FILE: Record<Network, { env: string; file: string }> = {
  tiramisu: { env: "DATABASE_URL", file: "arkiv-agent.db" },
  rabdi: { env: "DATABASE_URL_RABDI", file: "arkiv-agent-rabdi.db" },
  sorbet: { env: "DATABASE_URL_SORBET", file: "arkiv-agent-sorbet.db" },
};

/** A decode project as a classifier sees it: its datasets as the catalogue built them, never its inferred name. */
export type BenchProject = { id: string; label: string; isLabel: boolean; seeded: boolean; live: number; datasets: readonly Dataset[] };

/**
 * A classifier under test. Later stages register theirs here; `sampling` says what it reads, for the report.
 * `prepare` is a network-level step run once before `classify` (e.g. gathering evidence) and timed with it.
 */
export type Classifier = { name: string; sampling: Record<string, string>; prepare?: () => void; classify: (p: BenchProject) => Purpose };

/** The words the production decode classifies a project by (`assembleDecode`): label projects' label, discriminators, field names. */
export const baselineVocabulary = (p: BenchProject) => [...(p.isLabel ? [p.label] : []), ...p.datasets.flatMap((d) => [...(d.discriminator ? [d.discriminator.value] : []), ...d.schema.map((f) => f.name)])];

export const CLASSIFIERS: Record<string, Classifier> = {
  baseline: {
    name: "baseline (purpose.ts word vote)",
    sampling: { vocabulary: "label (label projects), discriminator value, field names", previews: "none", categoricalValues: "none", history: "none" },
    classify: (p) => classifyPurpose(baselineVocabulary(p)),
  },
  // S2 (T04): times gathering every project's ProjectEvidence on the snapshot, with a cold history cache,
  // and logs what was read. Classifies exactly as the baseline: evidence isn't used until S3.
  evidence: {
    name: "evidence probe (S2: gathers ProjectEvidence; classifies as baseline)",
    sampling: {
      vocabulary: "as baseline",
      previews: `${BOUNDS.previewsPerGroup} per dataset and record kind, ${BOUNDS.previewsPerProject} per project, ${BOUNDS.previewsPerNetwork} per network; first 256 bytes; keys to depth 3, ${BOUNDS.keysPerDataset} per dataset`,
      categoricalValues: `str fields with at most ${BOUNDS.maxDistinctValues} distinct values; ${BOUNDS.valueFieldsPerDataset} fields x ${BOUNDS.valuesPerField} values per dataset; recurring (2+ records or 5%)`,
      history: `arkiv.schema tags and field names of records gone before the 7-day window; cached ${HISTORY_TTL_MS / 60_000} min per network`,
    },
    prepare: () => {
      const started = performance.now();
      const { evidence, historyMs } = loadNetworkEvidence();
      const all = [...evidence.values()];
      const sum = (f: (e: (typeof all)[number]) => number) => all.reduce((n, e) => n + f(e), 0);
      console.error(`evidence: ${all.length} projects, ${sum((e) => e.terms.length)} terms, ${sum((e) => e.stats.previewsRead)} previews read (${sum((e) => e.stats.previewsScanned)} scanned), ${sum((e) => e.stats.historySchemas)} history schemas attached, ${all.filter((e) => e.stats.relatedProjects).length} projects with related evidence; history ${historyMs.toFixed(0)} ms (cold), total ${(performance.now() - started).toFixed(0)} ms`);
    },
    classify: (p) => classifyPurpose(baselineVocabulary(p)),
  },
  // S3 (T05): the contextual stage exactly as decodeAggregates runs it (warm history, as after the store).
  context: {
    name: `context@${CLASSIFIER_VERSION} (S3: baseline vote, then classifyContext on ProjectEvidence)`,
    sampling: {
      vocabulary: "as baseline, plus the stage-2 vocabulary (context-rules.ts)",
      evidence: "ProjectEvidence as the evidence probe gathers it (S2 bounds)",
      history: "the stored summary, refreshed after the aggregate store at most every 15 min (not in the aggregate step)",
    },
    prepare: () => {
      context = contextClassifier(loadNetworkEvidence(undefined, { history: "current" }).evidence).classify;
    },
    classify: (p) => context!(p.id, baselineVocabulary(p)),
  },
};
let context: ((project: string, vocabulary: string[]) => Purpose) | null = null;

const flag = (argv: readonly string[], name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

/** Every decode project with its datasets, grouped exactly as `assembleDecode` groups them. */
export function benchProjects(decodeProjects: readonly DecodeProject[], catalogue: readonly Dataset[], seeded: readonly Dataset[]): BenchProject[] {
  const seededIds = new Set(seeded.map((d) => d.id));
  const datasets = [...catalogue.filter((d) => !d.isLoadGenerator && !seededIds.has(d.id)), ...seeded];
  const grouped = Map.groupBy(datasets, projectId);
  return decodeProjects.map((p) => {
    const list = grouped.get(p.id) ?? [];
    return { id: p.id, label: p.label, isLabel: p.isLabel, seeded: list.length > 0 && list.every((d) => seededIds.has(d.id)), live: p.live, datasets: list };
  });
}

/** Runs `classify` over every project, timed; the results by project id. */
export function classifyAll(projects: readonly BenchProject[], c: Classifier): { ms: number; purposes: Map<string, Purpose> } {
  const started = performance.now();
  c.prepare?.();
  const purposes = new Map(projects.map((p) => [p.id, c.classify(p)]));
  return { ms: performance.now() - started, purposes };
}

const time = <T>(fn: () => T): [T, number] => {
  const started = performance.now();
  const value = fn();
  return [value, performance.now() - started];
};

/** The child: one network, its env already pointing at the snapshot. Returns the report (without provenance hashes). */
function runNetwork(network: Network, candidateName: string, evalOut?: string, evalInclude: readonly string[] = [], evalSet?: string): Omit<NetworkReport, "snapshot" | "seedProfile"> {
  setDefaultNetwork(network);
  const baseline = CLASSIFIERS.baseline!;
  const candidate = CLASSIFIERS[candidateName];
  if (!candidate) throw new Error(`Unknown classifier "${candidateName}": one of ${Object.keys(CLASSIFIERS).join(", ")}`);
  const [catalogue, catalogueMs] = time(() => loadCatalogue());
  // Production order: the history summary is refreshed after a store, so a run finds it warm. Timed apart.
  const [, historyRefreshMs] = time(() => refreshHistory());
  const [, decodeBaselineMs] = time(() => decodeAggregates(undefined, { context: false }));
  const [decodeEntries, decodeMs] = time(() => decodeAggregates());
  const [, pulseMs] = time(() => pulseAggregates());
  const [, costMs] = time(() => costAggregates());
  const decode = decodeEntries[0]![1] as { projects: DecodeProject[] };
  const projects = benchProjects(decode.projects, catalogue.datasets, loadSeededInput()?.datasets ?? []);
  const b = classifyAll(projects, baseline);
  const c = classifyAll(projects, candidate);
  const stored = new Map(decode.projects.map((p) => [p.id, p.purpose]));
  // The stored decode now runs the contextual stage: the context candidate must reproduce it exactly.
  const storedAgainst = candidateName === "context" ? "candidate" : "baseline";
  const against = storedAgainst === "candidate" ? c : b;
  const baselineMismatches = projects.filter((p) => JSON.stringify(stored.get(p.id)) !== JSON.stringify(against.purposes.get(p.id))).length;
  const rows: BenchRow[] = projects.map((p) => ({ id: p.id, live: p.live, seeded: p.seeded, baseline: b.purposes.get(p.id)!.archetype, candidate: c.purposes.get(p.id)!.archetype }));
  if (evalOut) writeEvalSample(network, projects, rows, evalOut, evalInclude);

  const db = openSqlite();
  const undecoded = (db.prepare(`SELECT COUNT(*) AS n FROM "Entity" WHERE status = 'live' AND "decodedBlock" IS NULL`).get() as { n: number }).n;
  const live = (db.prepare(`SELECT COUNT(*) AS n FROM "Entity" WHERE status = 'live'`).get() as { n: number }).n;
  const coverage = [`${undecoded} of ${live} live indexed records not decoded yet (outside the catalogue and every classifier)`];
  if (rows.some((r) => r.seeded)) coverage.push("genesis-seeded datasets come from the seed profile (field names and top values), with no payload previews in the index");
  const timings: Timings = { catalogueMs, decodeMs, pulseMs, costMs, baselineClassifyMs: b.ms, candidateClassifyMs: c.ms, decodeBaselineMs, historyRefreshMs };
  let evaluation: NetworkReport["evaluation"];
  if (evalSet) {
    const entries = (JSON.parse(readFileSync(evalSet, "utf8")) as { projects: EvalEntry[] }).projects;
    const byHandle = new Map(projects.map((p) => [evalHandle(network, p.id), { baseline: b.purposes.get(p.id)!, candidate: c.purposes.get(p.id)! }]));
    const results = evaluate(network, entries, byHandle);
    const missing = entries.filter((e) => e.network === network).length - results.length;
    if (results.length || missing) evaluation = { wrongBaseline: wrong(results, "baseline"), wrongCandidate: wrong(results, "candidate"), judged: results.length, markdown: evalMarkdown(results, missing) };
  }
  return {
    network, indexedBlock: readCursor(db)?.indexedBlock ?? 0, classifiers: { baseline: baseline.name, candidate: candidate.name },
    sampling: { baseline: baseline.sampling, candidate: candidate.sampling }, baselineMismatches, storedAgainst, timings, ...(evaluation && { evaluation }),
    peakRssMb: Math.round(process.resourceUsage().maxRSS / 1024), coverage, rows,
  };
}

/** `--eval-sample`: the fixed S3 evaluation set for this network, with what to judge each project by (scratch only: it carries labels). */
/** `include`: dataset-name fragments of reference projects to add beyond the sample (given on the command line, never stored). */
function writeEvalSample(network: Network, projects: readonly BenchProject[], rows: readonly BenchRow[], out: string, include: readonly string[] = []): void {
  const size = EVAL_SIZE[network];
  if (!size) return;
  const { evidence } = loadNetworkEvidence();
  const byId = new Map(projects.map((p) => [p.id, p]));
  const baselineOf = new Map(rows.map((r) => [r.id, r.baseline]));
  const sampled = selectEvalSet(rows.filter((r) => !r.seeded), size);
  const extra = projects.filter((p) => !sampled.includes(p.id) && p.datasets.some((d) => include.some((f) => d.name.startsWith(f)))).map((p) => p.id);
  const picks = [...sampled, ...extra].map((id) => {
    const p = byId.get(id)!;
    return { handle: evalHandle(network, id), id, reference: extra.includes(id), label: p.label, baseline: baselineOf.get(id), live: p.live, datasets: p.datasets.map((d) => `${d.name} (${d.liveCount})`), terms: evalTerms(evidence.get(id), 40) };
  });
  writeFileSync(out, `${JSON.stringify(picks, null, 2)}\n`);
}

function sha256(path: string): Promise<string> {
  return new Promise((ok, fail) => {
    const hash = createHash("sha256");
    createReadStream(path).on("data", (b) => hash.update(b)).on("error", fail).on("end", () => ok(hash.digest("hex")));
  });
}

/** `sqlite3 .backup` of `source`, opened read-only, into `dest`. */
export function snapshot(source: string, dest: string): void {
  const r = spawnSync("sqlite3", [`file:${source}?mode=ro`, `.backup "${dest.replaceAll('"', '""')}"`], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sqlite3 .backup of ${basename(source)} failed: ${(r.stderr || r.error?.message || "").trim()}`);
}

async function main(argv: string[]) {
  const child = flag(argv, "--child") as Network | undefined;
  const candidate = flag(argv, "--candidate") ?? "baseline";
  if (child) {
    const report = runNetwork(child, candidate, flag(argv, "--eval-out"), flag(argv, "--eval-include")?.split(",") ?? [], flag(argv, "--eval-set"));
    writeFileSync(flag(argv, "--report")!, JSON.stringify(report));
    return;
  }
  const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
  const at = (p: string) => (isAbsolute(p) ? p : join(root, p));
  const sourceDir = at(flag(argv, "--source-dir") ?? "data");
  const seedSource = at(flag(argv, "--seed-dir") ?? join(sourceDir, "seed"));
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const out = at(flag(argv, "--out") ?? join(tmpdir(), "arkiv-classify-bench", stamp));
  if (out === root || out.startsWith(`${root}/`)) throw new Error("--out must be outside the repo: the snapshots are large copies of the index.");
  const networks = (flag(argv, "--network")?.split(",") ?? NETWORKS.filter((n) => existsSync(join(sourceDir, DB_FILE[n].file)))) as Network[];
  const keep = argv.includes("--keep");
  // The fixed S3 evaluation set, judged on every run that has it (`--eval-set none` to skip).
  const evalSetArg = flag(argv, "--eval-set") ?? "missions/2026-12-14-classification-enhance/bench/eval-set.json";
  const evalSet = evalSetArg !== "none" && existsSync(at(evalSetArg)) ? at(evalSetArg) : null;
  const scratch = join(out, "snapshots");
  mkdirSync(scratch, { recursive: true });

  const reports: NetworkReport[] = [];
  for (const network of networks) {
    if (!NETWORKS.includes(network)) throw new Error(`Unknown network "${network}"`);
    const source = join(sourceDir, DB_FILE[network].file);
    const copy = join(scratch, DB_FILE[network].file);
    console.error(`${network}: snapshot`);
    snapshot(source, copy);
    // The seed profile is read, never written; a copy keeps the run on fixed input too.
    const profile = join(seedSource, network, "seed-profile.json");
    const seedDir = join(scratch, "seed");
    let seedProfile: NetworkReport["seedProfile"] = null;
    if (existsSync(profile)) {
      mkdirSync(join(seedDir, network), { recursive: true });
      copyFileSync(profile, join(seedDir, network, "seed-profile.json"));
      seedProfile = { sha256: await sha256(join(seedDir, network, "seed-profile.json")) };
    }
    const snap = { sha256: await sha256(copy), bytes: statSync(copy).size };
    console.error(`${network}: classify`);
    const reportPath = join(out, `${network}.child.json`);
    const r = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--child", network, "--candidate", candidate, "--report", reportPath, ...(evalSet ? ["--eval-set", evalSet] : []), ...(argv.includes("--eval-sample") ? ["--eval-out", join(out, `${network}.eval.json`), ...(flag(argv, "--eval-include") ? ["--eval-include", flag(argv, "--eval-include")!] : [])] : [])], {
      stdio: ["ignore", "ignore", "inherit"],
      env: { ...process.env, [DB_FILE[network].env]: `file:${copy}`, ARKIV_SEED_DIR: seedDir },
    });
    if (r.status !== 0) throw new Error(`${network}: benchmark run failed (exit ${r.status})`);
    const report: NetworkReport = { ...JSON.parse(readFileSync(reportPath, "utf8")), snapshot: snap, seedProfile };
    rmSync(reportPath);
    writeFileSync(join(out, `${network}.json`), `${JSON.stringify(report, null, 2)}\n`);
    writeFileSync(join(out, `${network}.md`), `${networkMarkdown(report)}\n`);
    reports.push(report);
    if (!keep) rmSync(join(scratch, DB_FILE[network].file), { force: true });
  }
  if (!keep) rmSync(scratch, { recursive: true, force: true });
  writeFileSync(join(out, "report.md"), `# Classification benchmark\n\n${reports.map(networkMarkdown).join("\n\n")}\n`);
  for (const r of reports) {
    const all = r.rows.length;
    const unclear = r.rows.filter((x) => x.baseline === "unclear").length;
    console.log(`${r.network} block ${r.indexedBlock}: ${all} projects, ${unclear} unclear (baseline), ${r.rows.filter((x) => x.baseline !== x.candidate).length} changed, ${r.peakRssMb} MB peak`);
  }
  console.log(`report: ${join(out, "report.md")}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main(process.argv).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}

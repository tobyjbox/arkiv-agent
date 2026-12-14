/**
 * The metric maths for the classification benchmark (classification-enhance S1b, brief Phase 5). Pure,
 * so it is unit-tested apart from the snapshot and the index: the CLI is `classify-bench.ts`.
 */

/** One project as both classifiers saw it. `seeded`: every dataset in it is genesis-seeded (Sorbet). */
export type BenchRow = { id: string; live: number; seeded: boolean; baseline: string; candidate: string };

/** Which projects a set of figures covers: Sorbet's seeded data is reported apart (Phase 5). */
export type Scope = "all" | "written" | "seeded";
export const SCOPES: readonly Scope[] = ["all", "written", "seeded"];

export const UNCLEAR = "unclear";
export const FINANCE = "finance";

export type Summary = {
  projects: number;
  /** Live records across those projects. */
  live: number;
  /** Projects with any archetype but "unclear". */
  classified: number;
  unclear: number;
  finance: number;
  /** Projects per archetype, "unclear" included, keys A to Z. */
  byArchetype: Record<string, number>;
};

export type Transition = { from: string; to: string; projects: number; live: number };

export type Transitions = {
  /** Projects whose archetype differs between the two classifiers. */
  changed: number;
  /** Unclear under the baseline, any archetype under the candidate. */
  nowClassified: number;
  /** Classified under the baseline, unclear under the candidate. */
  nowUnclear: number;
  /** Off-diagonal cells only: most projects first, then from, then to. */
  table: Transition[];
};

export const inScope = (rows: readonly BenchRow[], scope: Scope) =>
  scope === "all" ? rows : rows.filter((r) => r.seeded === (scope === "seeded"));

export function summarise(rows: readonly BenchRow[], side: "baseline" | "candidate"): Summary {
  const byArchetype: Record<string, number> = {};
  for (const r of rows) byArchetype[r[side]] = (byArchetype[r[side]] ?? 0) + 1;
  const unclear = byArchetype[UNCLEAR] ?? 0;
  return {
    projects: rows.length,
    live: rows.reduce((n, r) => n + r.live, 0),
    classified: rows.length - unclear,
    unclear,
    finance: byArchetype[FINANCE] ?? 0,
    byArchetype: Object.fromEntries(Object.entries(byArchetype).sort(([a], [b]) => a.localeCompare(b))),
  };
}

export function transitions(rows: readonly BenchRow[]): Transitions {
  const cells = new Map<string, Transition>();
  let nowClassified = 0;
  let nowUnclear = 0;
  for (const r of rows) {
    if (r.baseline === r.candidate) continue;
    if (r.baseline === UNCLEAR) nowClassified++;
    else if (r.candidate === UNCLEAR) nowUnclear++;
    const key = `${r.baseline}\u0000${r.candidate}`;
    const cell = cells.get(key) ?? cells.set(key, { from: r.baseline, to: r.candidate, projects: 0, live: 0 }).get(key)!;
    cell.projects++;
    cell.live += r.live;
  }
  const table = [...cells.values()].sort((a, b) => b.projects - a.projects || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  return { changed: table.reduce((n, t) => n + t.projects, 0), nowClassified, nowUnclear, table };
}

/** A signed difference for the report: "+3", "-2", "0". */
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Milliseconds as seconds with one decimal: "4.2 s". */
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Milliseconds with one decimal, for the classifier itself: "3.4 ms". */
export const millis = (ms: number) => `${ms.toFixed(1)} ms`;

export type Timings = {
  catalogueMs: number;
  decodeMs: number;
  pulseMs: number;
  costMs: number;
  baselineClassifyMs: number;
  candidateClassifyMs: number;
  /** The decode aggregate with the baseline alone, when `decodeMs` ran the contextual stage (S3 on): then the candidate's aggregate time is measured, not estimated. */
  decodeBaselineMs?: number;
  /** The history read the indexer now does after storing the aggregates (outside the aggregate step), at most every 15 minutes. */
  historyRefreshMs?: number;
};

/** The production aggregate run: catalogue build plus the decode, pulse and cost aggregates. */
export const aggregateMs = (t: Timings) => t.catalogueMs + (t.decodeBaselineMs ?? t.decodeMs) + t.pulseMs + t.costMs;

/**
 * The aggregate run with the candidate in place of the baseline: measured with the baseline, so the
 * candidate's is an estimate (its classify time swapped in) until it runs inside decode (S5).
 */
export const candidateAggregateMs = (t: Timings) =>
  t.decodeBaselineMs === undefined ? aggregateMs(t) - t.baselineClassifyMs + t.candidateClassifyMs : t.catalogueMs + t.decodeMs + t.pulseMs + t.costMs;

export type NetworkReport = {
  network: string;
  indexedBlock: number;
  /** sha256 of the snapshot file the run read, and its size. */
  snapshot: { sha256: string; bytes: number };
  /** sha256 of the seed profile copied beside it; null on networks without one. */
  seedProfile: { sha256: string } | null;
  classifiers: { baseline: string; candidate: string };
  /** What each classifier reads, as it declares it. */
  sampling: { baseline: Record<string, string>; candidate: Record<string, string> };
  /** Projects whose harness result (baseline, or the contextual candidate when decode runs it) differs from the purpose the production decode stored: should be 0. */
  baselineMismatches: number;
  /** What `baselineMismatches` compared the stored decode with. */
  storedAgainst?: "baseline" | "candidate";
  /** The fixed S3 evaluation set on this network: judged results, how many are gone from the snapshot, and the markdown. */
  evaluation?: { wrongBaseline: number; wrongCandidate: number; judged: number; markdown: string };
  timings: Timings;
  /** Peak resident memory of the run's process, MB (Node's maxRSS: harness overhead included). */
  peakRssMb: number;
  coverage: string[];
  rows: BenchRow[];
};

/** The Phase 5 table for one scope: baseline, candidate, difference. */
export function metricsTable(report: NetworkReport, scope: Scope): string {
  const rows = inScope(report.rows, scope);
  const b = summarise(rows, "baseline");
  const c = summarise(rows, "candidate");
  const t = transitions(rows);
  const line = (name: string, x: string | number, y: string | number, d: string) => `| ${name} | ${x} | ${y} | ${d} |`;
  const count = (name: string, x: number, y: number) => line(name, x, y, signed(y - x));
  const timed = (name: string, x: number, y: number, unit: (ms: number) => string, note = "") => line(name, unit(x), `${unit(y)}${note}`, `${signed(Math.round(y - x))} ms`);
  const out = [
    "| Metric | Baseline | Candidate | Difference |",
    "| --- | ---: | ---: | ---: |",
    count("Total projects", b.projects, c.projects),
    count("Live records", b.live, c.live),
    count("Classified projects", b.classified, c.classified),
    count("Unclear projects", b.unclear, c.unclear),
    count("Finance projects", b.finance, c.finance),
    line("Projects changing category", "", t.changed, ""),
    line("Previously unclear projects now classified", "", t.nowClassified, ""),
    line("Classified projects now unclear", "", t.nowUnclear, ""),
    report.evaluation && scope === "all"
      ? count("Incorrect classifications in reviewed sample", report.evaluation.wrongBaseline, report.evaluation.wrongCandidate)
      : line("Incorrect classifications in reviewed sample", "n/a", "n/a", "S5"),
  ];
  // Runtime and memory are per network run, not per scope.
  if (scope === "all") {
    const tm = report.timings;
    out.push(
      timed("Classification runtime", tm.baselineClassifyMs, tm.candidateClassifyMs, millis),
      timed("Total aggregate runtime", aggregateMs(tm), candidateAggregateMs(tm), seconds, tm.decodeBaselineMs === undefined ? " (est.)" : ""),
      line("Peak memory", `${report.peakRssMb} MB`, `${report.peakRssMb} MB`, "same run"),
    );
  }
  return out.join("\n");
}

export function transitionTable(rows: readonly BenchRow[]): string {
  const t = transitions(rows);
  if (!t.table.length) return "No project changes category.";
  return ["| From | To | Projects | Live records |", "| --- | --- | ---: | ---: |", ...t.table.map((x) => `| ${x.from} | ${x.to} | ${x.projects} | ${x.live} |`)].join("\n");
}

export function archetypeTable(rows: readonly BenchRow[]): string {
  const b = summarise(rows, "baseline").byArchetype;
  const c = summarise(rows, "candidate").byArchetype;
  const ids = [...new Set([...Object.keys(b), ...Object.keys(c)])].sort((x, y) => (b[y] ?? 0) - (b[x] ?? 0) || x.localeCompare(y));
  return ["| Archetype | Baseline | Candidate | Difference |", "| --- | ---: | ---: | ---: |", ...ids.map((id) => `| ${id} | ${b[id] ?? 0} | ${c[id] ?? 0} | ${signed((c[id] ?? 0) - (b[id] ?? 0))} |`)].join("\n");
}

/** One network's markdown section: provenance, then the Phase 5 table per scope with projects in it. */
export function networkMarkdown(r: NetworkReport): string {
  const kv = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join("; ");
  const parts = [
    `## ${r.network}`,
    "",
    `- Indexed block: ${r.indexedBlock}`,
    `- Snapshot: sha256 \`${r.snapshot.sha256.slice(0, 16)}\`, ${r.snapshot.bytes} bytes${r.seedProfile ? `; seed profile sha256 \`${r.seedProfile.sha256.slice(0, 16)}\`` : ""}`,
    `- Classifiers: baseline \`${r.classifiers.baseline}\`, candidate \`${r.classifiers.candidate}\``,
    `- Sampling (baseline): ${kv(r.sampling.baseline)}`,
    ...(r.classifiers.candidate === r.classifiers.baseline ? [] : [`- Sampling (candidate): ${kv(r.sampling.candidate)}`]),
    `- Harness ${r.storedAgainst ?? "baseline"} vs stored decode: ${r.baselineMismatches} mismatches`,
    `- Timings: catalogue ${seconds(r.timings.catalogueMs)}, decode ${seconds(r.timings.decodeMs)}${r.timings.decodeBaselineMs === undefined ? "" : ` (baseline alone ${seconds(r.timings.decodeBaselineMs)}; added ${millis(r.timings.decodeMs - r.timings.decodeBaselineMs)})`}, pulse ${seconds(r.timings.pulseMs)}, cost ${seconds(r.timings.costMs)}${r.timings.historyRefreshMs === undefined ? "" : `; history refresh after the store ${seconds(r.timings.historyRefreshMs)} (every 15 min, outside the aggregate step)`}`,
    ...r.coverage.map((c) => `- Coverage: ${c}`),
  ];
  // Genesis-seeded and written projects get rows of their own wherever a network has seeded ones (Sorbet).
  const hasSeeded = r.rows.some((x) => x.seeded);
  for (const scope of SCOPES) {
    const rows = inScope(r.rows, scope);
    if (scope !== "all" && !hasSeeded) continue;
    parts.push("", `### ${r.network}: ${scope === "all" ? "all projects" : scope === "seeded" ? "genesis-seeded projects" : "written projects"}`, "", metricsTable(r, scope));
  }
  if (r.evaluation) parts.push("", `### ${r.network}: evaluation set`, "", r.evaluation.markdown);
  parts.push("", `### ${r.network}: archetypes`, "", archetypeTable(r.rows), "", `### ${r.network}: category transitions`, "", transitionTable(r.rows));
  return parts.join("\n");
}

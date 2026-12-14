// The S3 evaluation set (classification-enhance ASSESSMENT §5 S3): fixed before any tuning, so the
// contextual classifier is measured on projects it was not shaped by. Selection is a seeded hash of the
// project id within each baseline archetype, with seats per archetype in proportion to the square root of
// its size: Unclear (most projects) can't take every seat, and small archetypes still get one.
import { createHash } from "node:crypto";
import type { ProjectEvidence, Purpose } from "@arkiv-agent/decode";

export const EVAL_SEED = "classification-enhance/s3-eval/2026-12-14";
export const EVAL_SIZE: Readonly<Record<string, number>> = { rabdi: 40, tiramisu: 20 };

/** A stable, non-reversible handle for a project in committed notes: no label or wallet text. */
export const evalHandle = (network: string, id: string) => `${network.slice(0, 1)}-${createHash("sha256").update(`${EVAL_SEED}|${network}|${id}`).digest("hex").slice(0, 10)}`;

const order = (id: string) => createHash("sha256").update(`${EVAL_SEED}|${id}`).digest("hex");

/** `n` project ids, stratified by baseline archetype (seats ∝ √size, D'Hondt), lowest seeded hash first within each. */
export function selectEvalSet(rows: readonly { id: string; baseline: string }[], n: number): string[] {
  const strata = new Map<string, string[]>();
  for (const r of rows) (strata.get(r.baseline) ?? strata.set(r.baseline, []).get(r.baseline)!).push(r.id);
  for (const ids of strata.values()) ids.sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : a.localeCompare(b)));
  const seats = new Map([...strata.keys()].map((k) => [k, 0]));
  const names = [...strata.keys()].sort();
  for (let picked = 0; picked < Math.min(n, rows.length); picked++) {
    let best: string | null = null;
    let bestScore = -1;
    for (const k of names) {
      const size = strata.get(k)!.length;
      if (seats.get(k)! >= size) continue;
      const score = Math.sqrt(size) / (seats.get(k)! + 1);
      if (score > bestScore) [best, bestScore] = [k, score];
    }
    seats.set(best!, seats.get(best!)! + 1);
  }
  return names.flatMap((k) => strata.get(k)!.slice(0, seats.get(k)!));
}

/**
 * Evidence to judge a sampled project by, safe to commit: structural terms only (fields, categorical
 * values, payload keys and columns, related, historical). Name terms are left out, since a label or a
 * dataset name can carry the project's real name. One entry per term, its strongest source first.
 */
export function evalTerms(e: ProjectEvidence | undefined, limit = 24): string[] {
  if (!e) return [];
  const best = new Map<string, string>();
  for (const t of e.terms) {
    if (t.source === "name" || t.weight === "weak") continue;
    if (!best.has(t.term)) best.set(t.term, t.source);
  }
  return [...best].slice(0, limit).map(([term, source]) => (source === "field" ? term : `${term} (${source})`));
}

/** One project of the fixed set (eval-set.json). */
export type EvalEntry = { handle: string; network: string; baseline: string; expected: string; subcategory?: string; acceptable?: string[]; evidence: string; reference?: boolean };
export type Outcome = "right" | "acceptable" | "wrong";
type Side = { archetype: string; subcategory?: string; strength?: string; outcome: Outcome };
export type EvalResult = { handle: string; reference: boolean; expected: string; baseline: Side; candidate: Side };

export const judge = (e: Pick<EvalEntry, "expected" | "acceptable">, archetype: string): Outcome =>
  archetype === e.expected ? "right" : e.acceptable?.includes(archetype) ? "acceptable" : "wrong";

/** The set's entries for one network, judged by handle; entries whose project is gone from the snapshot are left out. */
export function evaluate(network: string, entries: readonly EvalEntry[], byHandle: ReadonlyMap<string, { baseline: Purpose; candidate: Purpose }>): EvalResult[] {
  return entries.filter((e) => e.network === network && byHandle.has(e.handle)).map((e) => {
    const { baseline, candidate } = byHandle.get(e.handle)!;
    const side = (p: Purpose): Side => ({ archetype: p.archetype, ...(p.subcategory && { subcategory: p.subcategory }), ...(p.strength && { strength: p.strength }), outcome: judge(e, p.archetype) });
    return { handle: e.handle, reference: e.reference ?? false, expected: e.expected + (e.subcategory ? `/${e.subcategory}` : ""), baseline: side(baseline), candidate: side(candidate) };
  });
}

export const wrong = (results: readonly EvalResult[], side: "baseline" | "candidate") => results.filter((r) => r[side].outcome === "wrong").length;

/** Counts per outcome, then every project where the two disagree or either is wrong. */
export function evalMarkdown(results: readonly EvalResult[], missing: number): string {
  const count = (side: "baseline" | "candidate", o: Outcome) => results.filter((r) => r[side].outcome === o).length;
  const label = (s: Side) => `${s.archetype}${s.subcategory ? `/${s.subcategory}` : ""}${s.strength ? ` (${s.strength})` : ""}`;
  const shown = results.filter((r) => r.baseline.archetype !== r.candidate.archetype || r.baseline.outcome === "wrong" || r.candidate.outcome === "wrong");
  return [
    `${results.length} projects judged${missing ? `, ${missing} gone from this snapshot` : ""}. Expected and acceptable answers were fixed before tuning (bench/eval-set.md).`,
    "",
    "| Outcome | Baseline | Candidate |", "| --- | ---: | ---: |",
    ...(["right", "acceptable", "wrong"] as const).map((o) => `| ${o} | ${count("baseline", o)} | ${count("candidate", o)} |`),
    "",
    ...(shown.length ? ["| Handle | Expected | Baseline | Candidate |", "| --- | --- | --- | --- |",
      ...shown.map((r) => `| ${r.handle}${r.reference ? " (ref)" : ""} | ${r.expected} | ${label(r.baseline)}: ${r.baseline.outcome} | ${label(r.candidate)}: ${r.candidate.outcome} |`)] : ["No disagreements and no errors."]),
  ].join("\n");
}

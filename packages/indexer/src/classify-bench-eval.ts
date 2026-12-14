// The S3 evaluation set (classification-enhance ASSESSMENT §5 S3): fixed before any tuning, so the
// contextual classifier is measured on projects it was not shaped by. Selection is a seeded hash of the
// project id within each baseline archetype, with seats per archetype in proportion to the square root of
// its size: Unclear (most projects) can't take every seat, and small archetypes still get one.
import { createHash } from "node:crypto";
import type { ProjectEvidence } from "@arkiv-agent/decode";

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

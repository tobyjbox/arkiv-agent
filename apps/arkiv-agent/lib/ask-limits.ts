// What Rabdi can't run (design/08 §2 "Ask query limits on Rabdi", A06): its query language has no
// NOT, and a filter on an attribute stored unindexed matches nothing. Such a plan is refused with
// a reason, never sent as a silent 0 rows. Client-safe (types only): the card and the run route share it.
import type { AskPlan, AskQuery } from "@arkiv-agent/ask";

export type AskLimit = { path: number[]; kind: "not" | "unindexed"; attr: string; message: string };
/** A dataset's columns as Ask knows them; `indexed: false` from T09's decoding. */
export type LimitColumn = { name: string; indexed?: false };

const NOT_MESSAGE = "Rabdi can't filter on 'not equal to' yet: its query language has no NOT. Remove this condition, or ask on Tiramisu.";

function unindexedMessage(attr: string, columns: readonly LimitColumn[]): string {
  const indexed = columns.filter((c) => c.indexed !== false && c.name !== attr).map((c) => c.name);
  const some = indexed.length ? `: ${indexed.slice(0, 5).join(", ")}${indexed.length > 5 ? ", …" : ""}` : "";
  return `'${attr}' isn't an indexed attribute on Rabdi, so Arkiv can't filter on it. Remove it, or filter on an indexed one${some}.`;
}

/** Every condition Rabdi can't run, with the path "Remove condition" deletes. `columns` null: dataset unknown, NOT checks only. */
export function rabdiLimits(plan: AskPlan, columns: readonly LimitColumn[] | null): AskLimit[] {
  const unindexed = new Set((columns ?? []).filter((c) => c.indexed === false).map((c) => c.name));
  const out: AskLimit[] = [];
  const walk = (q: AskQuery, path: number[]) => {
    if (q.op === "not") {
      // The whole NOT goes: removing only its inner condition would leave an empty NOT.
      const attr = firstAttr(q.term);
      out.push({ path, kind: "not", attr, message: NOT_MESSAGE });
      return;
    }
    if (q.op === "and" || q.op === "or") return q.terms.forEach((t, i) => walk(t, [...path, i]));
    if (!("attr" in q)) return;
    if (q.op === "ne") out.push({ path, kind: "not", attr: q.attr, message: NOT_MESSAGE });
    else if (unindexed.has(q.attr)) out.push({ path, kind: "unindexed", attr: q.attr, message: unindexedMessage(q.attr, columns ?? []) });
  };
  if (plan.where) walk(plan.where, []);
  return out;
}

const firstAttr = (q: AskQuery): string => ("attr" in q ? q.attr : q.op === "not" ? firstAttr(q.term) : "terms" in q ? firstAttr(q.terms[0]!) : "");

/** Whether a chip at `path` sits inside a refused condition (it gets the warn style). */
export const isLimited = (limits: readonly AskLimit[], path: readonly number[]) =>
  limits.some((l) => l.path.length <= path.length && l.path.every((p, i) => p === path[i]));

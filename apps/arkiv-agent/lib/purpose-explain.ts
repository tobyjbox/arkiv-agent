/**
 * What the decode project panel says under "Appears to be" (classification-enhance S4, ASSESSMENT §4.7).
 * Pure, so the mapping is unit-tested apart from the panel.
 *
 * A purpose the contextual stage decided carries a strength word, a fixed summary sentence and its
 * evidence by source; it is never shown as a percentage (owner, 2026-12-14). A purpose the baseline
 * decided, and every purpose in an older stored aggregate (no `classifier`), keeps today's text:
 * "N% of the evidence" and "Words in its names".
 */
import type { ArchetypeId, EvidenceDetailSource, Purpose, Strength } from "@arkiv-agent/decode";
// The purpose module has no database imports, so it is safe in the browser bundle.
import { archetypeLabel } from "@arkiv-agent/decode/purpose";

export type EvidenceGroup = { title: string; terms: string[] };

export type PurposeView =
  | { kind: "baseline"; label: string; share: string | null; words: string[] }
  | {
    kind: "context";
    label: string;
    subcategory: string | null;
    strength: Strength;
    summary: string | null;
    groups: EvidenceGroup[];
    alternatives: { label: string; strength: Strength }[];
    /** What the names alone said, when the contextual stage changed it. */
    before: string | null;
  };

/** Evidence groups in reading order: what the project holds now, then related datasets, then history. */
const GROUPS: readonly { title: string; sources: readonly EvidenceDetailSource[] }[] = [
  { title: "Names", sources: ["name"] },
  { title: "Fields", sources: ["field"] },
  { title: "Values", sources: ["attribute-value"] },
  { title: "Record contents", sources: ["payload-field", "payload-column"] },
  { title: "Related datasets (same creator and namespace)", sources: ["related"] },
  { title: "History (records no longer live)", sources: ["historical"] },
];

/** "market-data" -> "market data". */
export const subcategoryLabel = (id: string) => id.replaceAll(/[-_]+/g, " ").trim();

export const STRENGTH_TEXT: Record<Strength, string> = { strong: "Strong evidence", moderate: "Moderate evidence", weak: "Weak evidence" };

const label = (id: ArchetypeId) => archetypeLabel(id);

export function purposeView(p: Purpose): PurposeView {
  if (p.classifier !== "context@1" || !p.strength) {
    const share = p.archetype === "unclear" ? null : `${Math.round(p.confidence * 100)}% of the evidence${p.runnerUp ? `, then ${label(p.runnerUp).toLowerCase()}` : ""}`;
    return { kind: "baseline", label: label(p.archetype), share, words: p.evidence };
  }
  const details = p.evidenceDetails ?? [];
  const groups = GROUPS.flatMap(({ title, sources }) => {
    const terms = [...new Set(details.filter((d) => sources.includes(d.source)).map((d) => d.term))];
    return terms.length ? [{ title, terms }] : [];
  });
  return {
    kind: "context",
    label: label(p.archetype),
    subcategory: p.subcategory ? subcategoryLabel(p.subcategory) : null,
    strength: p.strength,
    summary: p.summary ?? null,
    groups,
    alternatives: (p.alternatives ?? []).map((a) => ({ label: label(a.archetype), strength: a.strength })),
    before: p.baseline && p.baseline.archetype !== p.archetype ? label(p.baseline.archetype) : null,
  };
}

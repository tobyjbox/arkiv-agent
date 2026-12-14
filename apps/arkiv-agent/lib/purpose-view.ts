import type { ArchetypeId, EvidenceDetailSource, Purpose } from "@arkiv-agent/decode";
// The purpose module has no database imports, so it is safe in the browser bundle.
import { archetypeLabel } from "@arkiv-agent/decode/purpose";

/**
 * What the project panel's "Appears to be" section shows for one purpose (classification-enhance S4).
 * Stage-2 results (`context@1`) get a strength word, a fixed summary, evidence grouped by where it was
 * found and alternatives. Baseline results and old `decode:v1` aggregates without the new fields get a
 * strength word from the baseline vote (baselineStrength) and "Words in its names". No percentage anywhere (T10, F08-1).
 * Only terms are shown, as plain text (T06): never dataset ids, previews or values beyond terms.
 */
export type EvidenceGroup = { title: string; terms: string[] };
export type PurposeView = {
  label: string;
  subcategory: string | null;
  /** "Strong evidence", "Moderate evidence" or "Weak evidence"; null for Unclear. */
  measure: string | null;
  summary: string | null;
  groups: EvidenceGroup[];
  /** Shown when there are no groups. */
  empty: string;
  alternatives: string[];
  /** What the names alone suggested, when stage 2 overrode them. */
  baseline: string | null;
};

const GROUPS: { title: string; sources: EvidenceDetailSource[] }[] = [
  { title: "In its names", sources: ["name"] },
  { title: "In its field names", sources: ["field"] },
  { title: "In its values", sources: ["attribute-value"] },
  { title: "In its record contents", sources: ["payload-field", "payload-column"] },
  { title: "In related projects", sources: ["related"] },
  { title: "In its earlier records", sources: ["historical"] },
];

/** Mid-sentence form: "finance", but "AI agents and compute" keeps its acronym. */
const lower = (id: ArchetypeId) => archetypeLabel(id).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const isContextual = (p: Purpose) => p.classifier === "context@1" && p.evidenceDetails !== undefined;

function groupsOf(p: Purpose): EvidenceGroup[] {
  const details = p.evidenceDetails ?? [];
  return GROUPS.map(({ title, sources }) => ({
    title,
    terms: [...new Set(details.filter((d) => sources.includes(d.source)).map((d) => d.term))],
  })).filter((g) => g.terms.length > 0);
}

/**
 * The baseline's vote as a strength word (F08-1): names alone are never "strong" (stage 2 keeps that for
 * rule matches). "moderate" when nothing else got enough words, or the top domain holds at least two
 * thirds of the name words (twice all the rest); otherwise "weak".
 */
export const baselineStrength = (p: Purpose): "moderate" | "weak" =>
  !p.runnerUp || p.confidence >= 2 / 3 ? "moderate" : "weak";

function baselineView(p: Purpose): PurposeView {
  const isUnclear = p.archetype === "unclear";
  return {
    label: archetypeLabel(p.archetype), subcategory: null,
    measure: isUnclear ? null : `${capital(baselineStrength(p))} evidence`,
    summary: null,
    groups: p.evidence.length ? [{ title: "Words in its names", terms: p.evidence }] : [],
    empty: "Its names gave no clue.",
    // The runner-up had enough words to count but lost the vote, so it is a weak alternative.
    alternatives: !isUnclear && p.runnerUp ? [`${archetypeLabel(p.runnerUp)} (weak)`] : [], baseline: null,
  };
}

export function purposeView(p: Purpose): PurposeView {
  if (!isContextual(p)) return baselineView(p);
  const isUnclear = p.archetype === "unclear";
  return {
    label: archetypeLabel(p.archetype),
    subcategory: p.subcategory ? p.subcategory.replaceAll("-", " ") : null,
    measure: !isUnclear && p.strength ? `${capital(p.strength)} evidence` : null,
    summary: p.summary ?? null,
    groups: groupsOf(p),
    // Unclear with rivals means the data pointed several ways; without any, nothing readable pointed anywhere.
    empty: !isUnclear ? "No single word stood out." : p.alternatives?.length ? "Its data points more than one way, so it stays unclear." : "Nothing in its names, fields, values or records pointed to a purpose.",
    alternatives: (p.alternatives ?? []).map((a) => `${archetypeLabel(a.archetype)} (${a.strength})`),
    baseline: p.baseline && p.baseline.archetype !== p.archetype
      ? p.baseline.archetype === "unclear" ? "Its names alone gave no clue." : `Its names alone suggested ${lower(p.baseline.archetype)}.`
      : null,
  };
}

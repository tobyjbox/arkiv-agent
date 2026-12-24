// Stage 2: the contextual classifier (classification-enhance S3, ASSESSMENT §4.1-4.3). A pure function of a
// project's ProjectEvidence and the baseline vote. It decides only when the baseline is Unclear, wins by a
// word or less, rests on generic words, or a combined-signal rule contradicts it; otherwise the baseline
// stands. S3b (owner: Unclear near zero): thin or split evidence gives the best-scoring archetype as
// *weak*, its rivals as alternatives; a project whose sampled payloads are all opaque binary reads as
// storage (weak). Unclear is left only for a project with no readable evidence at all.
// T14 (owner: "Fix patterns"): a weak Files pick needs real file evidence, and a weak pick needs an own
// strong word, so id-only, name-only and uncorroborated opaque projects stay Unclear.
import { createHash } from "node:crypto";
import { CONTEXT_VOCABULARY, type Rule, RULES } from "./context-rules.ts";
import { EVIDENCE_VERSION, type EvidenceTerm, type ProjectEvidence } from "./evidence.ts";
import { VOUCHING } from "./purpose.ts";
import type { ArchetypeId, EvidenceDetail, Purpose, Strength } from "./types.ts";

/** Part of every cache key: a rule or weight change reclassifies everything at the next run (§4.8). */
export const CLASSIFIER_VERSION = 6;

/** §4.2 weights. Payload keys are strong only in combination (2 each, and only when 2+ match). */
const MIN_SCORE = 6;
const MIN_TERMS = 2;
const CLEAR_RATIO = 1.5;
const DATASET_SHARE = 0.4;
const MAX_DETAILS = 12;
const MAX_EVIDENCE = 8;
/** S3b fallback: at least one supporting or strong term. */
const FALLBACK_SCORE = 1;
/** The winner must lead by a whole point, so a generic (0.5) word never decides between two readings; or have twice the
 * runner-up's score (classification-identity T01), as the 40% cap shrinks a whole word's lead below a point. */
const FALLBACK_MARGIN = 1;
const FALLBACK_RATIO = 2;
export const OPAQUE_SUMMARY = "Its records carry only opaque binary payloads and hash references, so it reads as a store of files or blobs.";

export const RELATED_SUMMARY = "Its own records name little; the projects related to it (same creator and namespace) point this way.";

/** The S3b weak pick: one strong or supporting term at least, leading by a whole point. Among readings tied on
 * score: more strong or supporting terms, then the best word higher up (name, field, payload, value), then words
 * that recur more in its own data, then a domain over an infrastructure reading. A generic word never decides;
 * a reading still level with another gives no pick. */
function leads(ranked: readonly Score[], e: ProjectEvidence): Score | null {
  const [top, second] = ranked;
  if (!top) return null;
  if (!second || top.score - second.score >= FALLBACK_MARGIN || top.score >= FALLBACK_RATIO * second.score) return isPickable(top) ? top : null;
  const tied = ranked.filter((s) => s.score === top.score);
  if (tied.length < 2) return null;
  const key = (s: Score) => [-s.terms, sourceRank(s), -prevalence(s, e), isInfrastructure(s.archetype) ? 1 : 0];
  const order = (a: Score, b: Score) => key(a).reduce((d, v, i) => d || v - key(b)[i]!, 0);
  const [first, next] = [...tied].sort(order);
  return isPickable(first!) && order(first!, next!) < 0 ? first! : null;
}

/** Enough for a weak pick: two strong or supporting words, or one found in a name, field or payload (a lone
 * categorical value is the least reliable evidence: S2 samples at most 8 per field). */
const isPickable = (s: Score) => s.score >= FALLBACK_SCORE && hasOwnStrong(s) && s.terms >= 1;
const hasOwnStrong = (s: Score) => s.hits.some((t) => isOwn(t) && t.weight === "strong");

/** T14: what makes a weak Files pick: a file signature or media content type (both give `blob`) or a word of the
 * Files vocabulary (file, chunk, manifest, release, repo, compiler, ...), its own or a related project's. Short ids,
 * project-name words or opaque payloads alone are not file evidence. */
export const hasFileEvidence = (e: ProjectEvidence) => e.terms.some((t) => t.weight !== "weak" && (CONTEXT_VOCABULARY.get(t.term) ?? []).includes("files"));

// Identity, registry, files and test words turn up inside apps of every domain, so they say less about purpose.
const INFRASTRUCTURE: ReadonlySet<ArchetypeId> = new Set(["identity", "registry", "files", "test"]);
const isInfrastructure = (a: ArchetypeId) => INFRASTRUCTURE.has(a);

/** Where a reading's best word was found: a dataset's own name says most about its purpose, a value least. */
const SOURCE_RANK: Record<EvidenceTerm["source"], number> = { name: 0, field: 1, "payload-key": 2, "payload-column": 2, value: 3, "payload-value": 3, related: 4, historical: 4 };
const sourceRank = (s: Score) => Math.min(...s.hits.filter((t) => t.weight !== "weak").map((t) => SOURCE_RANK[t.source]));

/** How often a reading's strong or supporting words occur across the project's own evidence (every dataset, field and value). */
const prevalence = (s: Score, e: ProjectEvidence) => {
  const words = new Set(s.hits.filter((t) => t.weight !== "weak").map((t) => t.term));
  return e.terms.filter((t) => isOwn(t) && words.has(t.term)).length;
};

/** Every sampled payload preview was read and none could be scanned (binary, hex or sealed). */
export const isOpaque = (e: ProjectEvidence) => e.stats.previewsRead > 0 && e.stats.previewsScanned === 0;

const isPayload = (t: EvidenceTerm) => t.source === "payload-key" || t.source === "payload-column" || t.source === "payload-value";
const isOwn = (t: EvidenceTerm) => t.source !== "related" && t.source !== "historical";
/** Followups T01: `sha` and `swarm` fields point at content held elsewhere, in apps of every kind (T15's judges read
 * two such apps by their other words). They still name Files when nothing else does, but count as one point. */
const REFERENCE: ReadonlySet<string> = new Set(["sha", "swarm"]);
const valueOf = (t: EvidenceTerm) => (t.weight === "weak" ? 0.5 : t.weight === "supporting" || REFERENCE.has(t.term) ? 1 : isPayload(t) ? 2 : 3);
/** Classification-identity T01: without an own word for identity itself, each vouching word (claim, witness, revoked, ...)
 * is one point for identity, so any subject word outweighs it; alone they still name identity, as weak. */
const isIdentityWord = (t: EvidenceTerm) => isOwn(t) && t.weight !== "weak" && !VOUCHING.has(t.term);
const better = (a: EvidenceTerm, b: EvidenceTerm) => valueOf(a) - valueOf(b) || (isOwn(a) ? 1 : 0) - (isOwn(b) ? 1 : 0);

type Score = { archetype: Exclude<ArchetypeId, "unclear">; score: number; terms: number; hits: EvidenceTerm[]; /** Identity on vouching words alone. */ isVouchedOnly?: boolean };
type Fired = { rule: Rule; families: number; hits: EvidenceTerm[] };

/** Per archetype: each distinct term once (its strongest occurrence), payload and related caps, one dataset ≤ 40% with 3+ datasets. */
export function contextScores(e: ProjectEvidence, opts: { isRelatedAlone?: boolean } = {}): Score[] {
  const best = new Map<Score["archetype"], Map<string, EvidenceTerm>>();
  for (const t of e.terms) {
    for (const a of CONTEXT_VOCABULARY.get(t.term) ?? []) {
      const m = best.get(a) ?? best.set(a, new Map()).get(a)!;
      const prev = m.get(t.term);
      if (!prev || better(t, prev) > 0) m.set(t.term, t);
    }
  }
  const out: Score[] = [];
  for (const [archetype, m] of best) {
    let hits = [...m.values()];
    const payload = hits.filter((t) => isPayload(t) && t.weight === "strong");
    if (payload.length < 2) hits = hits.filter((t) => !payload.includes(t));
    if (!opts.isRelatedAlone && !hits.some((t) => isOwn(t) && t.weight === "strong")) hits = hits.filter((t) => t.source !== "related");
    const isVouchedOnly = archetype === "identity" && !hits.some(isIdentityWord);
    const points = (t: EvidenceTerm) => (isVouchedOnly ? Math.min(valueOf(t), 1) : valueOf(t));
    const total = hits.reduce((n, t) => n + points(t), 0);
    const byDataset = Map.groupBy(hits, (t) => t.dataset);
    const score = e.stats.datasets >= 3 ? [...byDataset.values()].reduce((n, l) => n + Math.min(l.reduce((s, t) => s + points(t), 0), DATASET_SHARE * total), 0) : total;
    if (hits.length) out.push({ archetype, score, terms: hits.filter((t) => t.weight !== "weak").length, hits: hits.sort((a, b) => better(b, a) || a.term.localeCompare(b.term)), ...(isVouchedOnly && { isVouchedOnly }) });
  }
  return out.sort((a, b) => b.score - a.score || a.archetype.localeCompare(b.archetype));
}

/** Rules with enough families present, from 2+ sources or datasets, with at least one own strong term among them (§4.3). */
export function firedRules(e: ProjectEvidence): Fired[] {
  const out: Fired[] = [];
  for (const rule of RULES) {
    const matched = rule.families.map((f) => e.terms.filter((t) => f.includes(t.term)).sort((a, b) => better(b, a)));
    const families = matched.filter((m) => m.length).length;
    const all = matched.flat();
    if (families < rule.need || !all.some((t) => isOwn(t) && t.weight === "strong")) continue;
    if (new Set(all.map((t) => `${t.source}|${t.dataset}`)).size < 2) continue;
    out.push({ rule, families, hits: matched.flatMap((m) => m.slice(0, 1)) });
  }
  return out;
}

const DETAIL_SOURCE: Record<EvidenceTerm["source"], EvidenceDetail["source"]> = {
  name: "name", field: "field", value: "attribute-value", "payload-key": "payload-field", "payload-column": "payload-column", "payload-value": "payload-field", related: "related", historical: "historical",
};
const detailOf = (t: EvidenceTerm): EvidenceDetail => ({ source: DETAIL_SOURCE[t.source], term: t.term, ...(t.dataset !== "label" && { dataset: t.dataset }) });
const uniqueTerms = (list: readonly EvidenceTerm[]) => [...new Map(list.map((t) => [t.term, t])).values()];

export type ContextInput = { evidence: ProjectEvidence | undefined; baseline: Purpose; /** Baseline winner's distinct words minus the runner-up's. */ margin: number };

/** `fallback: false` stops at S3's answer (no S3b weak picks): the pool "former Unclear" samples are drawn from. */
export function classifyContext({ evidence, baseline, margin }: ContextInput, opts: { fallback?: boolean } = {}): Purpose {
  if (!evidence) return baseline;
  const ranked = contextScores(evidence);
  const scoreOf = (a: ArchetypeId) => ranked.find((s) => s.archetype === a);
  // Rules: per archetype the one with most families; a second archetype's rule is a conflict unless clearly beaten.
  const rules = [...Map.groupBy(firedRules(evidence), (f) => f.rule.archetype).values()]
    .map((l) => l.sort((a, b) => b.families - a.families || (a.rule.id < b.rule.id ? -1 : 1))[0]!)
    .sort((a, b) => b.families - a.families || (scoreOf(b.rule.archetype)?.score ?? 0) - (scoreOf(a.rule.archetype)?.score ?? 0));
  const [topRule, nextRule] = rules;
  const ruleWins = topRule && (!nextRule || topRule.families > nextRule.families || (scoreOf(topRule.rule.archetype)?.score ?? 0) >= CLEAR_RATIO * (scoreOf(nextRule.rule.archetype)?.score ?? 0));
  const isConflict = Boolean(topRule && !ruleWins);

  const support = baseline.archetype === "unclear" ? undefined : scoreOf(baseline.archetype);
  const restsOnGeneric = baseline.archetype !== "unclear" && (support?.terms ?? 0) < MIN_TERMS;
  const contradicted = ruleWins ? topRule.rule.archetype !== baseline.archetype : isConflict && !rules.some((r) => r.rule.archetype === baseline.archetype);
  const runs = baseline.archetype === "unclear" || margin <= 1 || restsOnGeneric || contradicted;

  if (ruleWins && (runs || topRule.rule.archetype === baseline.archetype)) {
    const a = topRule.rule.archetype;
    const next = ranked.find((s) => s.archetype !== a);
    const isStrong = topRule.families >= 4 || (!nextRule && (scoreOf(a)?.score ?? 0) >= 2 * (next?.score ?? 0));
    return result(a, isStrong ? "strong" : "moderate", uniqueTerms([...topRule.hits, ...(scoreOf(a)?.hits ?? [])]), { rule: topRule.rule, conflict: nextRule?.rule.archetype });
  }
  if (!runs) return baseline;
  const [top, second] = ranked;
  const isClear = !isConflict && top && top.score >= MIN_SCORE && top.terms >= MIN_TERMS && (!second || top.score >= CLEAR_RATIO * second.score);
  if (isClear) return result(top.archetype, second && top.score < 2 * second.score ? "weak" : "moderate", top.hits, {});
  // Nothing decisive: a narrow but supported baseline stands; otherwise Unclear.
  if (baseline.archetype !== "unclear" && !restsOnGeneric && !contradicted) return baseline;
  if (opts.fallback === false) return result("unclear", "weak", [], { conflict: nextRule?.rule.archetype });
  // S3b: thin or split evidence still names its best reading, as weak, with the rivals beside it.
  // Not on generic words alone, not by a generic word's lead, not when two categories' rules both fired.
  // Vouching words don't compete with the subject words: identity on those alone is picked only when no subject reading
  // leads, or several of them agree against a lone subject word that scores no more.
  const vouched = ranked.find((s) => s.isVouchedOnly);
  const subject = leads(ranked.filter((s) => s !== vouched), evidence);
  const lead = vouched && (!subject || subject.score < vouched.score || (subject.score === vouched.score && subject.terms < vouched.terms)) && hasOwnStrong(vouched) ? vouched : subject;
  if (lead && !isConflict && (lead.archetype !== "files" || hasFileEvidence(evidence))) return result(lead.archetype, "weak", lead.hits, { conflict: nextRule?.rule.archetype, isFallback: true });
  // No own word to go on: what its related projects (same creator and namespace) clearly are, as weak.
  if (!ranked.some((s) => s.terms > 0)) {
    const [r1, r2] = contextScores({ ...evidence, terms: evidence.terms.filter((t) => t.source === "related") }, { isRelatedAlone: true });
    if (r1 && r1.score >= MIN_SCORE && r1.terms >= MIN_TERMS && (!r2 || r1.score >= CLEAR_RATIO * r2.score)) return result(r1.archetype, "weak", r1.hits, { summary: RELATED_SUMMARY, isFallback: true });
  }
  if (isOpaque(evidence) && hasFileEvidence(evidence)) return result("files", "weak", [], { summary: OPAQUE_SUMMARY, isFallback: true });
  return result("unclear", "weak", [], { conflict: nextRule?.rule.archetype });

  function result(archetype: ArchetypeId, strength: Strength, hits: readonly EvidenceTerm[], why: { rule?: Rule; conflict?: Score["archetype"] | undefined; summary?: string; isFallback?: boolean }): Purpose {
    const total = ranked.reduce((n, s) => n + s.score, 0);
    const own = archetype === "unclear" ? 0 : scoreOf(archetype)?.score ?? 0;
    const others = ranked.filter((s) => s.archetype !== archetype && s.terms >= (why.isFallback ? 1 : MIN_TERMS));
    const ceiling = own || (others[0]?.score ?? 0);
    const alternatives = others.filter((s) => s.score >= 0.5 * ceiling).slice(0, 2).map((s) => ({ archetype: s.archetype, strength: s.score >= 0.75 * ceiling ? ("moderate" as const) : ("weak" as const) }));
    if (why.conflict && why.conflict !== archetype && !alternatives.some((x) => x.archetype === why.conflict)) alternatives.unshift({ archetype: why.conflict, strength: "moderate" });
    return {
      archetype, confidence: total ? own / total : 0, evidence: hits.slice(0, MAX_EVIDENCE).map((t) => t.term),
      runnerUp: others[0]?.archetype ?? null, classifier: "context@1", ...(why.rule?.subcategory && { subcategory: why.rule.subcategory }),
      ...(archetype !== "unclear" && { strength }), ...((why.rule ?? why.summary) && { summary: why.rule?.summary ?? why.summary }),
      evidenceDetails: hits.slice(0, MAX_DETAILS).map(detailOf), ...(alternatives.length && { alternatives: alternatives.slice(0, 2) }),
      ...(archetype !== baseline.archetype && { baseline: { archetype: baseline.archetype, evidence: baseline.evidence } }),
    };
  }
}

/** Cache key for one project's result: same evidence, baseline and versions → same result. */
export const contextKey = ({ evidence, baseline, margin }: ContextInput) =>
  createHash("sha256").update(JSON.stringify([CLASSIFIER_VERSION, EVIDENCE_VERSION, margin, baseline.archetype, baseline.evidence, baseline.runnerUp, baseline.confidence, evidence?.terms ?? null, evidence ? isOpaque(evidence) : null])).digest("hex");

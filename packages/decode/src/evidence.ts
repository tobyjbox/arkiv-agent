// What a project's data says about its purpose, gathered for the stage-2 classifier (classification-enhance
// S2, ASSESSMENT §4.1-4.5). Pure: the inputs (catalogue datasets and records, a preview lookup and the
// history summary) are read once per aggregate run by `loadNetworkEvidence` (evidence-load.ts). The
// baseline classifier doesn't read any of this; S3 does.
//
// Every term passes `terms()` ([a-z]{2,24}), so evidence carries no values beyond safe structural words.
// Datasets are referred to by id, never by chain text.
import { createHash } from "node:crypto";
import { type Dataset, DISCRIMINATOR_ATTRS, LABEL_ATTRS, type Member } from "@arkiv-agent/catalogue";
import { CONTEXT_VOCABULARY, RULES } from "./context-rules.ts";
import { COLUMN_KEYS, isScannable, payloadKeys } from "./payload-keys.ts";
import { isSealed, privacyFlags } from "./privacy.ts";
import { terms } from "./terms.ts";

/** 2 (S3): people and identifier fields no longer give values; identifier-like text and free-text columns are dropped (T06 S6-M1).
 * 3 (S3b option c): wider value sample; payload values, plain-text previews, media signatures and content types, kept only as known vocabulary words.
 * 4 (T13 S13-L1): payload keys and column headers give only words the classifier knows (vocabulary or a rule), so a key named after a person gives nothing.
 * 5 (T14): `anchor` is generic (weak). */
export const EVIDENCE_VERSION = 6;

export type EvidenceSource = "name" | "field" | "value" | "payload-key" | "payload-column" | "payload-value" | "related" | "historical";
/** §4.2 initial classes: S3 turns them into weights. `supporting` never decides alone; `weak` never reaches a category alone. */
export type EvidenceWeight = "strong" | "supporting" | "weak";
export type EvidenceTerm = { term: string; source: EvidenceSource; dataset: string; weight: EvidenceWeight };

export type ProjectEvidence = {
  project: string;
  terms: EvidenceTerm[];
  /** What was read, for the report and the S3 explanation of coverage. */
  stats: { datasets: number; previewsRead: number; previewsScanned: number; historySchemas: number; relatedProjects: number };
};

/** A history summary entry: one creator's tagged schema seen only before the catalogue window. */
export type HistorySchema = { creator: string; schema: string; fields: string[]; records: number };

/** §4.5 bounds. */
export const BOUNDS = {
  valueFieldsPerDataset: 8,
  valuesPerField: 16,
  maxDistinctValues: 64,
  /** A recurring value covers at least this many records, or this share of the dataset. */
  minValueRecords: 2,
  minValueShare: 0.05,
  maxValueChars: 32,
  previewsPerGroup: 4,
  previewsPerProject: 32,
  previewsPerNetwork: 6_000,
  keysPerDataset: 24,
  columnsPerDataset: 32,
  /** Known vocabulary words from payload values and plain-text previews, per dataset. */
  payloadValuesPerDataset: 24,
  termsPerProject: 400,
} as const;

/** §4.2: generic words, weak wherever they come from. */
export const GENERIC = new Set([
  "price", "pool", "call", "asset", "log", "entry", "run", "source", "model", "record", "item", "event", "status", "state", "result", "name", "label", "amount", "count", "total",
  "time", "date", "day", "block", "owner", "user", "wallet", "address", "account", "info", "meta", "metadata", "config", "payload", "body", "message", "note", "tag", "group", "list",
  "number", "index", "level", "score", "mode", "flag", "option", "setting", "report", "check", "test", "sample", "example", "demo", "default", "public", "private", "new", "old", "ok",
  "error", "start", "end", "open", "close", "first", "last", "min", "max", "avg", "sum", "kind", "x", "y", "unit", "size", "rate", "chain", "network", "contract", "token", "column", "row", "field", "header",
  // T14: a lone `anchor` value marks id-only apps of every kind; judges in three blind samples called them Unclear.
  "anchor",
  // Followups T01: `sha` and `swarm` fields are references to content held elsewhere, in apps of every kind; T15's
  // judges did not read them as files.
  "sha", "swarm",
]);

/** Fields whose values may be personal or free text: their values never become evidence. */
const NO_VALUE_FIELDS = new Set(["name", "fullname", "handle", "username", "nickname", "user", "title", "description", "desc", "note", "comment", "message", "text", "body", "reason", "bio", "email", "memo", "caption", "content", "prompt", "query", "url", "uri", "path", "file", "filename",
  // People and accounts (S3: first names reached the values through `author`, `team` and `org`).
  "author", "owner", "creator", "member", "team", "org", "organization", "winner", "runner", "liker", "payee", "payer", "recipient", "sender", "human", "login", "customer",
  "assignee", "reviewer", "signer", "alias", "person", "contact", "buyer", "seller", "player", "participant", "nickname", "display", "avatar", "wallet", "address"]);
/** Identifier fields (`judgeId`, `run_id`, `swarmRef`): their values are handles, never categories. */
const ID_FIELD = /(?:^|[_.-])(?:ids?|key|hash|ref|nonce|uuid)$|[a-z0-9](?:Ids?|ID|Key|Hash|Ref|Nonce|Uuid)$/;
const CONTENT_TYPE_FIELD = /^(content[_-]?type|mime([_-]?type)?)$/i;
const SAFE_VALUE = /^[A-Za-z][A-Za-z0-9_.:/-]*$/;

const SOURCE_ORDER: Record<EvidenceSource, number> = { name: 0, field: 1, value: 2, "payload-key": 3, "payload-column": 4, "payload-value": 5, related: 6, historical: 7 };

/** Option c privacy rule (T06): text that is not a field name or a categorical attribute value gives only words the classifier already knows. */
const known = (text: string) => terms(text).filter((t) => CONTEXT_VOCABULARY.has(t));
/** S13-L1: payload keys and column headers are free-form too; they keep vocabulary and rule words only (rules need words like `extracted`). */
const RULE_WORDS: ReadonlySet<string> = new Set(RULES.flatMap((r) => r.families.flat()));
const knownKey = (text: string) => terms(text).filter((t) => CONTEXT_VOCABULARY.has(t) || RULE_WORDS.has(t));
/** File signatures of media and documents at the start of a hex preview: the payload is a stored file. */
const MEDIA_MAGIC = /^0x(?:ffd8ff|89504e47|47494638|52494646[0-9a-f]{8}57454250|25504446)/i;
/** Content types of stored files. */
const MEDIA_TYPE = /^(?:image|video|audio)\/|^application\/pdf\b/i;
/** A field whose values may be categorical (not personal, free text, an identifier or a content type). */
const isValueField = (name: string) => !NO_VALUE_FIELDS.has(name.toLowerCase()) && !terms(name).some((t) => NO_VALUE_FIELDS.has(t)) && !ID_FIELD.test(name) && !CONTENT_TYPE_FIELD.test(name);

const weightOf = (term: string, source: EvidenceSource, isLabel = false): EvidenceWeight =>
  GENERIC.has(term) ? "weak" : source === "related" || source === "historical" || isLabel ? "supporting" : "strong";

/** Sorted, deduplicated (one term per source and dataset), capped. Row order never changes the result. */
export function normalizeTerms(list: readonly EvidenceTerm[]): EvidenceTerm[] {
  const seen = new Map<string, EvidenceTerm>();
  for (const t of list) {
    const k = `${t.source}|${t.dataset}|${t.term}`;
    const prev = seen.get(k);
    // The stronger class wins when one term arrives twice (e.g. a label word that is also a dataset word).
    if (!prev || rank(t.weight) < rank(prev.weight)) seen.set(k, t);
  }
  return [...seen.values()]
    .sort((a, b) => SOURCE_ORDER[a.source] - SOURCE_ORDER[b.source] || a.dataset.localeCompare(b.dataset) || a.term.localeCompare(b.term))
    .slice(0, BOUNDS.termsPerProject);
}
const rank = (w: EvidenceWeight) => (w === "strong" ? 0 : w === "supporting" ? 1 : 2);

const byKey = (a: Member, b: Member) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
/** Live records first, then by key: a deterministic basis whatever order the rows came in. */
const basisOf = (members: readonly Member[]) => {
  const live = members.filter((m) => m.status === "live");
  return [...(live.length ? live : members)].sort(byKey);
};

/** Attributes that can't carry categorical evidence for this dataset. */
function excludedFields(d: Pick<Dataset, "discriminator" | "schema">): Set<string> {
  const out = new Set<string>([...LABEL_ATTRS, ...(d.discriminator ? [d.discriminator.name] : [])]);
  for (const f of privacyFlags(d.schema)) for (const name of f.fields) out.add(name);
  for (const f of d.schema) if (CONTENT_TYPE_FIELD.test(f.name) || terms(f.name).some((t) => NO_VALUE_FIELDS.has(t)) || NO_VALUE_FIELDS.has(f.name.toLowerCase()) || ID_FIELD.test(f.name)) out.add(f.name);
  return out;
}

/**
 * Recurring categorical values of a dataset's `str` attributes (secondary discriminators such as `kind`
 * under an `arkiv.schema` tag, `side`, `sector`): fields with at most 64 distinct values, discriminator
 * names first, then the fewest distinct; values that recur, look like identifiers rather than text, by count.
 */
export function categoricalValues(d: Pick<Dataset, "discriminator" | "schema">, members: readonly Member[]): { field: string; values: { value: string; records: number }[] }[] {
  const basis = basisOf(members);
  if (!basis.length) return [];
  const excluded = excludedFields(d);
  const counts = new Map<string, Map<string, number> | null>();
  for (const m of basis) {
    for (const [name, a] of m.attrs) {
      if (a.type !== "str" || excluded.has(name)) continue;
      let c = counts.get(name);
      if (c === null) continue;
      if (!c) counts.set(name, (c = new Map()));
      c.set(a.value, (c.get(a.value) ?? 0) + 1);
      if (c.size > BOUNDS.maxDistinctValues) counts.set(name, null);
    }
  }
  const priority = (name: string) => {
    const i = DISCRIMINATOR_ATTRS.indexOf(name);
    return i < 0 ? DISCRIMINATOR_ATTRS.length : i;
  };
  const fields = [...counts].flatMap(([field, c]) => {
    if (!c) return [];
    const values = [...c]
      .filter(([v, n]) => v.length <= BOUNDS.maxValueChars && SAFE_VALUE.test(v) && (n >= BOUNDS.minValueRecords || n / basis.length >= BOUNDS.minValueShare))
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .slice(0, BOUNDS.valuesPerField)
      .map(([value, records]) => ({ value, records }));
    return values.length ? [{ field, distinct: c.size, values }] : [];
  });
  return fields
    .sort((a, b) => priority(a.field) - priority(b.field) || a.distinct - b.distinct || a.field.localeCompare(b.field))
    .slice(0, BOUNDS.valueFieldsPerDataset)
    .map(({ field, values }) => ({ field, values }));
}

/** The secondary discriminator of a record (the first kind/type-like attribute that isn't the dataset's own), for sampling. */
const secondaryOf = (d: Pick<Dataset, "discriminator">, m: Member) => {
  for (const name of DISCRIMINATOR_ATTRS) {
    if (name === d.discriminator?.name) continue;
    const a = m.attrs.get(name);
    if (a?.type === "str") return a.value;
  }
  return "";
};

/**
 * Which records' previews to read for a project: up to 4 per dataset and record kind, taken in turn across
 * them so a large dataset or a common kind can't crowd out the rest, up to 32 per project. Deterministic:
 * live records first, then by key. Sealed and genesis-seeded datasets are skipped (no readable payload).
 */
export function previewSample(datasets: readonly Pick<Dataset, "id" | "discriminator" | "contentTypes">[], membersById: ReadonlyMap<string, readonly Member[]>, limit: number = BOUNDS.previewsPerProject): { dataset: string; key: string }[] {
  const queues: { dataset: string; keys: string[] }[] = [];
  for (const d of [...datasets].sort((a, b) => a.id.localeCompare(b.id))) {
    if (isSealed(d.contentTypes)) continue;
    const members = basisOf(membersById.get(d.id) ?? []).filter((m) => m.payloadBytes !== null && m.payloadBytes > 0);
    const groups = Map.groupBy(members, (m) => secondaryOf(d, m));
    for (const g of [...groups.keys()].sort()) queues.push({ dataset: d.id, keys: groups.get(g)!.slice(0, BOUNDS.previewsPerGroup).map((m) => m.key) });
  }
  const out: { dataset: string; key: string }[] = [];
  for (let round = 0; round < BOUNDS.previewsPerGroup && out.length < limit; round++) {
    for (const q of queues) {
      if (out.length >= limit) break;
      const key = q.keys[round];
      if (key !== undefined) out.push({ dataset: q.dataset, key });
    }
  }
  return out;
}

/** Plain text: not JSON-looking, not hex, not empty. */
const isText = (p: string) => !isScannable(p) && !/^0x[0-9a-f]*$/i.test(p) && /[a-z]{2}/i.test(p);

/** Keys and columns of a dataset's sampled previews, most common first, capped; known words from values and plain text. */
export function previewTerms(dataset: string, previews: readonly (string | null)[]): { terms: EvidenceTerm[]; scanned: number } {
  const keyCount = new Map<string, number>();
  const columnCount = new Map<string, number>();
  const valueCount = new Map<string, number>();
  const addValue = (t: string) => valueCount.set(t, (valueCount.get(t) ?? 0) + 1);
  let scanned = 0;
  for (const p of previews) {
    if (p !== null && MEDIA_MAGIC.test(p)) addValue("blob");
    if (p !== null && isText(p)) for (const t of new Set(known(p))) addValue(t);
    if (!isScannable(p)) continue;
    scanned++;
    const { keys, columns, values } = payloadKeys(p);
    for (const k of keys) keyCount.set(k, (keyCount.get(k) ?? 0) + 1);
    for (const c of columns) columnCount.set(c, (columnCount.get(c) ?? 0) + 1);
    for (const v of values) if (isValueField(v.key) && v.value.length <= BOUNDS.maxValueChars && SAFE_VALUE.test(v.value)) for (const t of known(v.value)) addValue(t);
  }
  const top = (m: Map<string, number>, n: number) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([k]) => k);
  const out: EvidenceTerm[] = [];
  // The key holding a column list (`columns`, `headers`) is structure, not evidence: its items are.
  for (const k of top(keyCount, BOUNDS.keysPerDataset).filter((k) => !COLUMN_KEYS.has(k.toLowerCase()))) for (const term of knownKey(k)) out.push({ term, source: "payload-key", dataset, weight: weightOf(term, "payload-key") });
  // T06 S6-M1: a column item is a header, never free text or a name: identifier-shaped and short, no spaces.
  const isHeader = (c: string) => c.length <= BOUNDS.maxValueChars && SAFE_VALUE.test(c);
  for (const c of top(columnCount, BOUNDS.columnsPerDataset).filter(isHeader)) for (const term of knownKey(c)) out.push({ term, source: "payload-column", dataset, weight: weightOf(term, "payload-column") });
  for (const term of top(valueCount, BOUNDS.payloadValuesPerDataset)) out.push({ term, source: "payload-value", dataset, weight: weightOf(term, "payload-value") });
  return { terms: out, scanned };
}

export const historyDatasetId = (h: Pick<HistorySchema, "creator" | "schema">) => `h${createHash("sha256").update(`history|${h.creator}|${h.schema}`).digest("hex").slice(0, 11)}`;
/** `battle-arena.scorecard` → battle-arena; null for an untagged or flat schema. */
export const namespaceOf = (schema: string | null | undefined) => schema?.match(/^([a-z0-9][a-z0-9_-]*)\.[a-z0-9]/i)?.[1]?.toLowerCase() ?? null;

/** A project's own evidence: names, fields, categorical values and payload structure of its current datasets. */
export function ownEvidence(p: { label: string; isLabel: boolean; datasets: readonly Dataset[] }, membersById: ReadonlyMap<string, readonly Member[]>, preview: (key: string) => string | null, budget: { previews: number }): { terms: EvidenceTerm[]; previewsRead: number; previewsScanned: number } {
  const out: EvidenceTerm[] = [];
  if (p.isLabel) for (const term of terms(p.label)) out.push({ term, source: "name", dataset: "label", weight: weightOf(term, "name", true) });
  for (const d of p.datasets) {
    if (d.nameSource === "discriminator") for (const term of terms(d.name)) out.push({ term, source: "name", dataset: d.id, weight: weightOf(term, "name") });
    for (const f of d.schema) for (const term of terms(f.name)) out.push({ term, source: "field", dataset: d.id, weight: weightOf(term, "field") });
    for (const c of d.contentTypes) for (const term of MEDIA_TYPE.test(c) ? ["blob"] : known(c.split(";")[0]!)) out.push({ term, source: "payload-value", dataset: d.id, weight: weightOf(term, "payload-value") });
    for (const { values } of categoricalValues(d, membersById.get(d.id) ?? [])) {
      for (const { value } of values) for (const term of terms(value)) out.push({ term, source: "value", dataset: d.id, weight: weightOf(term, "value") });
    }
  }
  const sample = previewSample(p.datasets, membersById, Math.min(BOUNDS.previewsPerProject, budget.previews));
  budget.previews -= sample.length;
  let scanned = 0;
  for (const [dataset, keys] of Map.groupBy(sample, (s) => s.dataset)) {
    const r = previewTerms(dataset, keys.map((s) => preview(s.key)));
    out.push(...r.terms);
    scanned += r.scanned;
  }
  return { terms: out, previewsRead: sample.length, previewsScanned: scanned };
}

export type NetworkEvidenceInput = {
  /** Decode projects' datasets (load generators already out), by project id. */
  projects: ReadonlyMap<string, { label: string; isLabel: boolean; datasets: readonly Dataset[] }>;
  membersById: ReadonlyMap<string, readonly Member[]>;
  preview: (key: string) => string | null;
  history: readonly HistorySchema[];
  /** Genesis-seeded dataset ids: no records or previews in the index. */
  seededIds?: ReadonlySet<string>;
};

/**
 * Evidence for every project on a network. Related evidence comes only from other projects that share
 * both an original creator and an `arkiv.schema` namespace with this one, and only from those shared
 * datasets. History attaches to a project by creator: by namespace when the creator has several projects,
 * to its only project otherwise. Projects are processed in id order, so the network preview budget is
 * deterministic.
 */
export function networkEvidence(input: NetworkEvidenceInput): Map<string, ProjectEvidence> {
  const seeded = input.seededIds ?? new Set<string>();
  const ids = [...input.projects.keys()].sort();
  const budget = { previews: BOUNDS.previewsPerNetwork };
  const own = new Map<string, ReturnType<typeof ownEvidence>>();
  for (const id of ids) {
    const p = input.projects.get(id)!;
    own.set(id, ownEvidence({ ...p, datasets: p.datasets.filter((d) => !seeded.has(d.id)) }, input.membersById, input.preview, budget));
    // Seeded datasets still give their names, fields and profile values (no records to sample).
    const s = p.datasets.filter((d) => seeded.has(d.id));
    if (s.length) own.get(id)!.terms.push(...ownEvidence({ label: p.label, isLabel: false, datasets: s }, new Map(), () => null, { previews: 0 }).terms, ...seededValueTerms(s));
  }

  // (creator, namespace) → the projects and datasets that share it.
  const creatorsOf = (d: Dataset) => new Set((input.membersById.get(d.id) ?? []).map((m) => (m.creator ?? m.owner).toLowerCase()));
  const shared = new Map<string, Map<string, Set<string>>>();
  const projectCreators = new Map<string, Set<string>>();
  const projectNamespaces = new Map<string, Set<string>>();
  for (const id of ids) {
    const creators = new Set<string>();
    const namespaces = new Set<string>();
    for (const d of input.projects.get(id)!.datasets) {
      const ns = namespaceOf(d.discriminator?.name === "arkiv.schema" ? d.discriminator.value : null);
      if (ns) namespaces.add(ns);
      for (const c of creatorsOf(d)) {
        creators.add(c);
        if (!ns) continue;
        const g = shared.get(`${c}|${ns}`) ?? shared.set(`${c}|${ns}`, new Map()).get(`${c}|${ns}`)!;
        (g.get(id) ?? g.set(id, new Set()).get(id)!).add(d.id);
      }
    }
    projectCreators.set(id, creators);
    projectNamespaces.set(id, namespaces);
  }
  const projectsOfCreator = new Map<string, string[]>();
  for (const id of ids) for (const c of projectCreators.get(id)!) (projectsOfCreator.get(c) ?? projectsOfCreator.set(c, []).get(c)!).push(id);

  const result = new Map<string, ProjectEvidence>();
  for (const id of ids) {
    const terms_: EvidenceTerm[] = [...own.get(id)!.terms];
    const related = new Set<string>();
    for (const group of shared.values()) {
      if (!group.has(id)) continue;
      for (const [other, datasets] of group) {
        if (other === id) continue;
        related.add(other);
        for (const t of own.get(other)!.terms) {
          if (datasets.has(t.dataset) && t.weight === "strong") terms_.push({ term: t.term, source: "related", dataset: t.dataset, weight: "supporting" });
        }
      }
    }
    let historySchemas = 0;
    for (const h of input.history) {
      const owners = projectsOfCreator.get(h.creator) ?? [];
      if (!owners.includes(id)) continue;
      const ns = namespaceOf(h.schema);
      const fits = owners.length === 1 || (ns !== null && projectNamespaces.get(id)!.has(ns));
      if (!fits) continue;
      historySchemas++;
      const dataset = historyDatasetId(h);
      for (const text of [h.schema, ...h.fields]) for (const term of terms(text)) terms_.push({ term, source: "historical", dataset, weight: weightOf(term, "historical") });
    }
    const o = own.get(id)!;
    result.set(id, {
      project: id, terms: normalizeTerms(terms_),
      stats: { datasets: input.projects.get(id)!.datasets.length, previewsRead: o.previewsRead, previewsScanned: o.previewsScanned, historySchemas, relatedProjects: related.size },
    });
  }
  return result;
}

/** Genesis-seeded datasets: categorical evidence from the profile's examples (its top values), as the catalogue copied them. */
function seededValueTerms(datasets: readonly Dataset[]): EvidenceTerm[] {
  const out: EvidenceTerm[] = [];
  for (const d of datasets) {
    const excluded = excludedFields(d);
    const fields = d.schema.filter((f) => f.type === "str" && !excluded.has(f.name)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, BOUNDS.valueFieldsPerDataset);
    for (const f of fields) for (const v of f.examples.slice(0, BOUNDS.valuesPerField)) {
      if (v.length <= BOUNDS.maxValueChars && SAFE_VALUE.test(v)) for (const term of terms(v)) out.push({ term, source: "value", dataset: d.id, weight: weightOf(term, "value") });
    }
  }
  return out;
}

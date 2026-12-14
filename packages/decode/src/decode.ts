import { loadCatalogue } from "@arkiv-agent/catalogue";
import { activeNetwork, entityStatuses, readAggregate, readAggregateMetadata } from "@arkiv-agent/db";
import { assembleDecode } from "./assemble.ts";
import { CLASSIFIER_VERSION, classifyContext, contextKey } from "./context.ts";
import type { ProjectEvidence } from "./evidence.ts";
import { loadNetworkEvidence } from "./evidence-load.ts";
import { classifyPurpose, rankVotes, voteMargin } from "./purpose.ts";
import { candidateRefs, type Target } from "./links.ts";
import { loadSeededInput, type SeededInput } from "./seeded.ts";
import type { Decode, DecodeWriterGroup, Purpose } from "./types.ts";

const KEY = "decode:v1";
const WRITER_GROUPS_KEY = "decode:writers:v1";

type ContextCache = Map<string, { key: string; purpose: Purpose }>;
/** Per network (§4.8): project id → (evidence hash, result). Unchanged projects reuse their result. */
const contextCaches = new Map<ReturnType<typeof activeNetwork>, ContextCache>();

/**
 * The contextual stage over one run's evidence: baseline vote, then `classifyContext`, cached by evidence
 * hash. Returns the classifier and a `done` that keeps only this run's projects in the cache.
 */
export function contextClassifier(evidence: ReadonlyMap<string, ProjectEvidence>, cache: ContextCache = new Map(), opts: { fallback?: boolean } = {}): { classify: (project: string, vocabulary: string[]) => Purpose; next: ContextCache } {
  const next: ContextCache = new Map();
  const classify = (project: string, vocabulary: string[]) => {
    const ranked = rankVotes(vocabulary);
    const input = { evidence: evidence.get(project), baseline: classifyPurpose(vocabulary, ranked), margin: voteMargin(ranked) };
    const key = contextKey(input);
    const hit = cache.get(project);
    const purpose = hit?.key === key ? hit.purpose : classifyContext(input, opts);
    next.set(project, { key, purpose });
    return purpose;
  };
  return { classify, next };
}

/** The decode of the current catalogue, as a `[key, value]` pair for the indexer to store. Reads the catalogue and looks up link targets outside it. */
/** `seeded`: a genesis-seeded network's seeded datasets and link edges (T06 supplies them; null elsewhere). */
/** `context: false` runs the baseline word vote alone, as before S3 (the benchmark's comparison); `fallback: false` stops at S3 (no S3b picks, never cached). */
export function decodeAggregates(seeded: SeededInput | null = loadSeededInput(), opts: { context?: boolean; fallback?: boolean } = {}): [string, Decode | DecodeWriterGroup[]][] {
  const { datasets, membersById, summary } = loadCatalogue();
  const known = new Map<string, Target>();
  for (const [datasetId, members] of membersById) {
    for (const m of members) known.set(m.key.toLowerCase(), { datasetId, owner: m.owner, isLive: m.status === "live" });
  }
  // Targets outside the catalogue (expired over a week ago, or not decoded): one lookup for all of them.
  const outside = new Set<string>();
  for (const members of membersById.values()) for (const m of members) for (const r of candidateRefs(m)) if (!known.has(r.value)) outside.add(r.value);
  for (const row of entityStatuses([...outside])) known.set(row.key.toLowerCase(), { datasetId: null, owner: row.owner, isLive: row.status === "live" });
  if (opts.context === false) {
    const { writerGroups, ...decode } = assembleDecode({ datasets, membersById, resolve: (key) => known.get(key) ?? null, indexedBlock: summary.indexedBlock, seeded });
    return [[KEY, decode], [WRITER_GROUPS_KEY, writerGroups]];
  }
  const network = activeNetwork();
  const { evidence } = loadNetworkEvidence(seeded, { history: "current" });
  const isS3 = opts.fallback === false;
  const context = contextClassifier(evidence, isS3 ? new Map() : contextCaches.get(network), { fallback: !isS3 });
  const { writerGroups, ...decode } = assembleDecode({ datasets, membersById, resolve: (key) => known.get(key) ?? null, indexedBlock: summary.indexedBlock, seeded, classify: context.classify });
  if (!isS3) contextCaches.set(network, context.next);
  return [[KEY, { ...decode, classifierVersion: CLASSIFIER_VERSION }], [WRITER_GROUPS_KEY, writerGroups]];
}

/** The decode as the indexer last stored it; null until it has. */
export const getStoredDecode = () => readAggregate<Decode>(KEY);
export const getDecodeMetadata = () => readAggregateMetadata(KEY);
export const getDecode = (): Decode | null => getStoredDecode()?.value ?? null;

/** Fetched when a reader opens a writer view, so the initial map payload stays small. */
export const getDecodeWriterGroups = (): DecodeWriterGroup[] | null => readAggregate<DecodeWriterGroup[]>(WRITER_GROUPS_KEY)?.value ?? null;

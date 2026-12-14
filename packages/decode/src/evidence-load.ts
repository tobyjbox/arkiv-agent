// Gathers the stage-2 evidence inputs for the active network once per aggregate run (classification-enhance
// S2): the catalogue already in memory (records, categorical values), payload previews by primary key,
// and the history summary from its own cache. No RPC: everything comes from the local index.
//
// The history read takes about 1.3 s on Rabdi, so the aggregate step never does it (S3): it uses the summary
// in memory, else the one stored with the aggregates. The indexer refreshes it after storing the aggregates
// (`refreshHistory`), at most every 15 minutes, so the next run picks it up.
import { HISTORY_BLOCKS, loadCatalogue } from "@arkiv-agent/catalogue";
import { activeNetwork, payloadPreviews, readAggregate, readCursor, readDb, schemaHistory } from "@arkiv-agent/db";
import { projectId } from "./assemble.ts";
import { EVIDENCE_VERSION, type HistorySchema, networkEvidence, type ProjectEvidence } from "./evidence.ts";
import { loadSeededInput, type SeededInput } from "./seeded.ts";

/** Owner decision (PLAN amendments): the history summary is recomputed at most every 15 minutes. */
export const HISTORY_TTL_MS = 15 * 60_000;
const MAX_FIELDS_PER_SCHEMA = 40;

/** Stored with the aggregates, so an indexer restart doesn't have to read history before its first run. */
export const HISTORY_KEY = "decode:history:v1";
export type HistoryCache = { at: number; version: number; value: HistorySchema[] };
/** Per network: one network's history must never answer for another's. */
const historyCaches = new Map<ReturnType<typeof activeNetwork>, HistoryCache>();

/** Folds `schemaHistory` rows into one entry per creator and schema, fields sorted by name. */
export function foldHistory(rows: readonly { creator: string; schema: string; field: string; records: number }[]): HistorySchema[] {
  const out = new Map<string, HistorySchema>();
  for (const r of rows) {
    const k = `${r.creator}|${r.schema}`;
    const h = out.get(k) ?? out.set(k, { creator: r.creator, schema: r.schema, fields: [], records: 0 }).get(k)!;
    if (r.field === "arkiv.schema") h.records = Math.max(h.records, r.records);
    else if (h.fields.length < MAX_FIELDS_PER_SCHEMA) h.fields.push(r.field);
  }
  return [...out.values()].map((h) => ({ ...h, fields: [...h.fields].sort() })).sort((a, b) => a.creator.localeCompare(b.creator) || a.schema.localeCompare(b.schema));
}

/** Reads the active network's index: schemas last seen before the catalogue's window. */
function readHistory(): HistorySchema[] {
  const db = readDb();
  const indexedBlock = readCursor(db)?.indexedBlock ?? 0;
  return foldHistory(schemaHistory(Math.max(0, indexedBlock - HISTORY_BLOCKS), db));
}

/** The history summary for the active network: cached for 15 minutes, and recomputed on an evidence version change. */
export function historySummary(now = Date.now(), read: () => HistorySchema[] = readHistory): { value: HistorySchema[]; cached: boolean; ms: number } {
  const network = activeNetwork();
  const cached = historyCaches.get(network);
  if (isCurrent(cached, now)) return { value: cached.value, cached: true, ms: 0 };
  const started = performance.now();
  const value = read();
  historyCaches.set(network, { at: now, version: EVIDENCE_VERSION, value });
  return { value, cached: false, ms: performance.now() - started };
}

/** For tests: forget every network's cached history. */
export const clearHistoryCache = () => historyCaches.clear();

const isCurrent = (c: HistoryCache | null | undefined, now: number): c is HistoryCache => !!c && c.version === EVIDENCE_VERSION && now - c.at >= 0 && now - c.at < HISTORY_TTL_MS;

/**
 * For the aggregate step: never reads the index. The summary in memory, else the stored one (any age: the
 * refresh after the store renews it), else none yet: on a network's very first run history is left out.
 */
const storedHistory = () => readAggregate<HistoryCache>(HISTORY_KEY)?.value ?? null;
export function currentHistory(stored: () => HistoryCache | null = storedHistory): HistorySchema[] {
  const network = activeNetwork();
  const cached = historyCaches.get(network);
  if (cached?.version === EVIDENCE_VERSION) return cached.value;
  const s = stored();
  if (s?.version !== EVIDENCE_VERSION) return [];
  historyCaches.set(network, s);
  return s.value;
}

/**
 * After the aggregates are stored: re-reads history when the summary is missing, older than 15 minutes or
 * from another evidence version. Returns the entry to store with the aggregates, or null when it is current.
 */
export function refreshHistory(now = Date.now(), read: () => HistorySchema[] = readHistory, stored: () => HistoryCache | null = storedHistory): [string, HistoryCache] | null {
  currentHistory(stored);
  if (isCurrent(historyCaches.get(activeNetwork()), now)) return null;
  const value: HistoryCache = { at: now, version: EVIDENCE_VERSION, value: read() };
  historyCaches.set(activeNetwork(), value);
  return [HISTORY_KEY, value];
}

/**
 * Evidence for every Decode project on the active network, from the catalogue as `decodeAggregates` sees
 * it (load generators out, seeded datasets from the seed profile). `history: "current"` (the aggregate
 * step) never reads the index for it; `"read"` refreshes it when stale (the benchmark's cold measurement).
 */
export function loadNetworkEvidence(seeded: SeededInput | null = loadSeededInput(), opts: { history?: "current" | "read" } = {}): { evidence: Map<string, ProjectEvidence>; historyMs: number; historyCached: boolean } {
  const { datasets, membersById } = loadCatalogue();
  const seededIds = new Set(seeded?.datasets.map((d) => d.id) ?? []);
  const all = [...datasets.filter((d) => !d.isLoadGenerator && !seededIds.has(d.id)), ...(seeded?.datasets ?? [])];
  const projects = new Map([...Map.groupBy(all, projectId)].map(([id, list]) => [id, { label: list[0]!.project.label, isLabel: list[0]!.project.method === "label", datasets: list }]));
  const history = opts.history === "current" ? { value: currentHistory(), ms: 0, cached: true } : historySummary();
  const evidence = networkEvidence({ projects, membersById, preview: payloadPreviews(), history: history.value, seededIds });
  return { evidence, historyMs: history.ms, historyCached: history.cached };
}

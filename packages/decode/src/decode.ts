import { loadCatalogue } from "@arkiv-agent/catalogue";
import { entityStatuses, readAggregate, readAggregateMetadata } from "@arkiv-agent/db";
import { assembleDecode } from "./assemble.ts";
import { candidateRefs, type Target } from "./links.ts";
import { loadSeededInput, type SeededInput } from "./seeded.ts";
import type { Decode, DecodeWriterGroup } from "./types.ts";

const KEY = "decode:v1";
const WRITER_GROUPS_KEY = "decode:writers:v1";

/** The decode of the current catalogue, as a `[key, value]` pair for the indexer to store. Reads the catalogue and looks up link targets outside it. */
/** `seeded`: a genesis-seeded network's seeded datasets and link edges (T06 supplies them; null elsewhere). */
export function decodeAggregates(seeded: SeededInput | null = loadSeededInput()): [string, Decode | DecodeWriterGroup[]][] {
  const { datasets, membersById, summary } = loadCatalogue();
  const known = new Map<string, Target>();
  for (const [datasetId, members] of membersById) {
    for (const m of members) known.set(m.key.toLowerCase(), { datasetId, owner: m.owner, isLive: m.status === "live" });
  }
  // Targets outside the catalogue (expired over a week ago, or not decoded): one lookup for all of them.
  const outside = new Set<string>();
  for (const members of membersById.values()) for (const m of members) for (const r of candidateRefs(m)) if (!known.has(r.value)) outside.add(r.value);
  for (const row of entityStatuses([...outside])) known.set(row.key.toLowerCase(), { datasetId: null, owner: row.owner, isLive: row.status === "live" });
  const { writerGroups, ...decode } = assembleDecode({ datasets, membersById, resolve: (key) => known.get(key) ?? null, indexedBlock: summary.indexedBlock, seeded });
  return [[KEY, decode], [WRITER_GROUPS_KEY, writerGroups]];
}

/** The decode as the indexer last stored it; null until it has. */
export const getStoredDecode = () => readAggregate<Decode>(KEY);
export const getDecodeMetadata = () => readAggregateMetadata(KEY);
export const getDecode = (): Decode | null => getStoredDecode()?.value ?? null;

/** Fetched when a reader opens a writer view, so the initial map payload stays small. */
export const getDecodeWriterGroups = (): DecodeWriterGroup[] | null => readAggregate<DecodeWriterGroup[]>(WRITER_GROUPS_KEY)?.value ?? null;

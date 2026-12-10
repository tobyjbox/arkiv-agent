export type AttrType = "bool" | "i32" | "u64" | "u256" | "dec" | "bytes32" | "str" | "addr" | "key";

/** Who a dataset belongs to, and how sure we are. Labels on Arkiv are not locks. */
export type Attribution = {
  /** The label value, or the writer's address when there is no label. */
  label: string;
  method: "label" | "creator";
  /** The attribute that carried the label (`project`, `app`, …), for queries. */
  labelAttr: string | null;
  /** True when the label was normalized (run-id suffix dropped), so queries use a prefix. */
  isPrefix: boolean;
  /** Heuristic, 0 to 1: shown so readers can judge it. */
  confidence: number;
  /** Set when unrelated wallets (no shared writers) use the same label. */
  conflictWallets: number | null;
  /**
   * Creator-grouped projects, and labelled ones whose label isn't readable (A34): a name guessed from what
   * the project writes (T29, design/10).
   * Display only, always marked as inferred; `label` stays the wallet for queries, URLs and cohorts.
   */
  inferred?: InferredName;
  /**
   * Labelled projects only: the inferred name this label replaced, until 7 days after (T37, design/10
   * "When a real label appears later"). `until` is ms since epoch.
   */
  previousInferred?: PreviousInferred;
};

export type PreviousInferred = { name: string; until: number };

/** Project Name Inferred. `confidence` below DISPLAY_MIN (0.5) is a hint, not a name to show. */
export type InferredName = {
  name: string;
  /** Lowercase head the name came from: the search key, and what `sharedWith` compares. */
  token: string;
  from: "dataset-prefix" | "ens" | "app-attr";
  confidence: number;
  /** Up to 3 source values (dataset names, ENS names, app ids), for the evidence line. */
  examples: string[];
  /** How many of the project's datasets (or values) agree, out of how many. */
  agree: number;
  of: number;
  /** Other wallets on this network with the same inferred name (not merged). */
  sharedWith: number;
  /** Set when the project has a real label that isn't readable (A34): the label, shown in the evidence. */
  rawLabel?: string;
};

export type Ownership = "app" | "user" | "mixed";

/**
 * `indexed: false` (Rabdi only) when some record carries the field unindexed: a query predicate on it
 * matches nothing, so Ask and snippets must not filter on it. Absent means queryable.
 */
export type SchemaField = { name: string; type: AttrType; presence: number; examples: string[]; indexed?: false };

/** An attribute by name and type, for presence checks. */
export type AttrRef = { name: string; type: AttrType };

/**
 * What picks a shape-named dataset's records out of everything its label or wallet writes: attributes
 * they all have and attributes none of them have, checked against the index (build.ts).
 */
export type Shape = { has: AttrRef[]; lacks: AttrRef[] };

export type Dataset = {
  /** Stable URL id: a hash of the grouping key. */
  id: string;
  name: string;
  /** `discriminator`: from a kind/type attribute value. `schema`: from the attribute names. */
  nameSource: "discriminator" | "schema";
  /** The attribute + value that defines it, if any (e.g. kind = "note"). */
  discriminator: { name: string; value: string } | null;
  /** Set for shape-named datasets that one query can read back; null otherwise. */
  shape: Shape | null;
  /** Why one query can't read this dataset back (it's browse-only), or null when it can. */
  unqueryable: string | null;
  project: Attribution;
  schema: SchemaField[];
  liveCount: number;
  writers: number;
  ownership: Ownership;
  /** Median planned lifetime of live records in blocks; null when they never expire. */
  medianLifetimeBlocks: number | null;
  firstWriteBlock: number;
  lastWriteBlock: number;
  writes24h: number;
  /** Creates per hour, oldest first, 24 points. */
  hourly24h: number[];
  contentTypes: string[];
  medianPayloadBytes: number | null;
  /** Most writes come from a high-volume owner (Arkiv's load generators). */
  isLoadGenerator: boolean;
  /** One writer, for SDK snippets (`ownedBy`); null when many. */
  soleOwner: string | null;
  /**
   * Genesis-seeded networks only (T06): the records the seed profile counted, which the index does not
   * hold. `liveCount` already includes them. Absent on every other dataset.
   */
  seeded?: import("./seed.ts").SeededFigures;
};

export type CatalogueSummary = {
  indexedBlock: number;
  chainHead: number;
  syncedAt: string | null;
  datasets: number;
  projects: number;
  /** Live records in the index, decoded or not. */
  liveRecords: number;
  /** Live records whose attributes are not decoded yet (excluded from datasets). */
  undecodedLive: number;
  writes24h: number;
  hourlyWrites24h: number[];
};

export type Catalogue = { summary: CatalogueSummary; datasets: Dataset[] };

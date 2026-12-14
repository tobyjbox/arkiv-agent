// Arkiv-Decode: what the index says about how projects model and use their data. Everything here is
// inferred from attribute names, types and record links; the UI presents it as inference.

import type { InferredName, PreviousInferred } from "@arkiv-agent/catalogue";

/** A group of record-to-record references: `attr` on records of `from` points at records of `to`. */
export type RefEdge = {
  from: string;
  /** The dataset the targets belong to; null when they are outside the catalogue (expired, deleted or never indexed). */
  to: string | null;
  attr: string;
  /** False when the attribute is a `key`; true when it is text or bytes32 holding a record key. */
  isImplicit: boolean;
  count: number;
  /** References from live records whose target is not live. */
  broken: number;
  /** References whose source and target have different owners. */
  crossWallet: number;
  /** Set when the counts are estimated from this many looked-up targets (seeded data, design/11 §2); absent when exact. */
  sample?: number;
};

export type ArchetypeId =
  | "marketplace" | "social" | "identity" | "registry" | "logistics" | "health" | "finance" | "game"
  | "civic" | "agents" | "telemetry" | "files" | "test" | "betting" | "unclear";

/** Which classifier decided: the baseline word vote, or the stage-2 contextual classifier (classification-enhance S3). */
export type ClassifierId = "baseline@1" | "context@1";
export type Strength = "strong" | "moderate" | "weak";
/** Where an explanation term came from: current names, fields, values and record structure; related datasets; history. */
export type EvidenceDetailSource = "name" | "field" | "attribute-value" | "payload-field" | "payload-column" | "related" | "historical";
export type EvidenceDetail = { source: EvidenceDetailSource; term: string; dataset?: string };

export type Purpose = {
  archetype: ArchetypeId;
  /** Share of the matched evidence that points at this archetype, 0 to 1. */
  confidence: number;
  /** Attribute, dataset or label words that matched. */
  evidence: string[];
  runnerUp: ArchetypeId | null;
  // Optional, added by the contextual stage (ASSESSMENT §4.7). Absent on older stored aggregates and on
  // purposes the baseline decided alone; readers fall back to `evidence`.
  classifier?: ClassifierId;
  subcategory?: string;
  /** A display word, never a percentage. */
  strength?: Strength;
  /** A fixed, reviewed sentence per rule: never chain text. */
  summary?: string;
  /** At most 12, every term a safe structural word ([a-z]{2,24}). */
  evidenceDetails?: EvidenceDetail[];
  alternatives?: { archetype: ArchetypeId; strength: Exclude<Strength, "strong"> }[];
  /** What the baseline said, when the contextual stage overrode it. */
  baseline?: { archetype: ArchetypeId; evidence: string[] };
};

export type PrivacyCategory = "contact" | "person" | "health" | "government id" | "location" | "financial" | "birth date" | "personal wallet";
export type PrivacyFlag = { category: PrivacyCategory; fields: string[] };

export type DecodeDataset = {
  id: string; name: string; live: number; writers: number; fields: number;
  flags: PrivacyFlag[];
  /** True when every content type on the dataset looks encrypted or sealed. */
  isSealed: boolean;
};

export type DecodeProject = {
  id: string; label: string; isLabel: boolean;
  /** Unlabelled projects: a name guessed from their data (T29/T32), shown only marked (design/10). */
  inferred?: InferredName;
  /** Labelled projects: the inferred name this label replaced, for 7 days (T37). */
  previousInferred?: PreviousInferred;
  live: number; writers: number;
  purpose: Purpose;
  /** Plain statements about how the data behaves: lifetime, ownership, links. */
  traits: string[];
  datasets: DecodeDataset[];
  refs: number; broken: number;
};

export type Convention = { name: string; projects: number; types: { type: string; projects: number }[] };
export type SharedShape = { fields: string[]; projects: string[]; datasets: string[] };
export type SharedBuilder = { a: string; b: string; wallets: number };

export type DecodeWriterGroup = {
  writer: string;
  namespace: string | null;
  projects: { id: string; datasets: string[] }[];
};

export type GraphNode = {
  id: string; kind: "project" | "dataset"; label: string; project: string; live: number; archetype: ArchetypeId; flags: number;
  /** A project label inferred from its data, drawn and searched with the inference marker. */
  inferred?: boolean;
  /** Latest indexed record mutation in the catalogue. Absent in older stored Decode aggregates. */
  lastWriteBlock?: number;
  /** Seeded at genesis (design/11): no writes, never expires. A project is seeded when all its datasets are. */
  seeded?: boolean;
};
export type GraphLink = { source: string; target: string; kind: "member" | "ref" | "shape" | "builder"; count: number; broken: number };

export type Decode = {
  indexedBlock: number;
  /** The contextual classifier's version when it ran; absent on aggregates stored before it (baseline only). */
  classifierVersion?: number;
  summary: {
    projects: number; datasets: number; refs: number; resolved: number; broken: number;
    crossProject: number; crossWallet: number; implicit: number; flaggedDatasets: number; sharedShapes: number; multiProjectWallets: number;
  };
  projects: DecodeProject[];
  refEdges: RefEdge[];
  conventions: Convention[];
  sharedShapes: SharedShape[];
  sharedBuilders: SharedBuilder[];
  nodes: GraphNode[];
  links: GraphLink[];
  /**
   * On a genesis-seeded network with its seeded summary: how many datasets come from it, whether record
   * links were traced on it (and from a sample), and up to 10 example record keys per seeded dataset,
   * which the map reads live from the node when a dataset is clicked. Absent elsewhere.
   */
  seeded?: { datasets: number; traced: boolean; sampledRefs: boolean; examples: Record<string, string[]> };
};

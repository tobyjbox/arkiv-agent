// Loads the sanitised classification fixtures (README.md) into the inputs Decode is built from: records
// grouped by the real catalogue (`buildDatasets`), split into the catalogue's window and history, with
// payload previews cut the way the indexer keeps them. Test-only; nothing here reads an index or the chain.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type AttrType, buildDatasets, HISTORY_BLOCKS, type Member } from "@arkiv-agent/catalogue";
import { assembleDecode, projectId } from "../../../src/assemble.ts";
import { contextClassifier } from "../../../src/decode.ts";
import { type HistorySchema, networkEvidence, type ProjectEvidence } from "../../../src/evidence.ts";
import { foldHistory } from "../../../src/evidence-load.ts";
import type { ArchetypeId, DecodeProject } from "../../../src/types.ts";

/** One record template; `count` copies of it. Array values cycle per copy, `{i}` is the copy's number. */
export type FixtureRecord = {
  owner: number;
  /** Original creator when ownership moved; defaults to `owner`. */
  creator?: number;
  status?: Member["status"];
  /** `history`: created before the catalogue's 7-day window, so only an index-wide query sees it. */
  age?: "current" | "history";
  count?: number;
  attrs: Record<string, [AttrType, string | string[]]>;
  /** A JSON payload; the preview is its first 256 bytes, as the indexer stores it. */
  payload?: unknown;
  /** A binary (or sealed) payload of this many bytes; the preview is hex. */
  binaryBytes?: number;
  contentType?: string;
};

/** Expected outcomes. `betting` is the primary category the owner approved for S3 (PLAN amendments). */
export type Expected = { archetype: ArchetypeId; subcategory?: string; acceptable?: string[]; mustNot?: string[] };

export type FixtureProject = {
  /** Which project entry: by its owner wallet number (creator-attributed) or its label. */
  match: { owner: number } | { label: string };
  /** What `classifyPurpose` gives today through `assembleDecode`: pinned so S1 changes no behaviour. */
  baseline: { archetype: ArchetypeId; evidence: string[] };
  expected: Expected;
  why: string;
};

export type Fixture = {
  id: string;
  /** `tuning` cases may shape weights and rules (S3); `evaluation` cases may not (ASSESSMENT §5 S3). */
  set: "tuning" | "evaluation";
  about: string;
  records: FixtureRecord[];
  projects: FixtureProject[];
};

export const INDEXED_BLOCK = 2_000_000;
const HISTORY_START = 400_000;
const DIR = dirname(fileURLToPath(import.meta.url));

/** Synthetic, recognisably fake wallets: 0x00…f1000 + n. */
export const wallet = (n: number) => `0x${(0xf1000 + n).toString(16).padStart(40, "0")}`;
const hash = (n: number, salt: number) => `0x${((n + 1) * 7919 + salt * 104_729).toString(16).padStart(64, "0")}`;

const utf8 = new TextDecoder("utf-8", { fatal: true });
/** Same rule as the indexer's `payloadPreview`: 256 bytes on a UTF-8 boundary, else 128 bytes as hex. */
export function previewOf(bytes: Uint8Array): string {
  const head = bytes.subarray(0, 256);
  try {
    return utf8.decode(bytes.length > 256 ? head.subarray(0, lastCharBoundary(head)) : head);
  } catch {
    return `0x${Buffer.from(head.subarray(0, 128)).toString("hex")}`;
  }
}

/** Copy of the indexer's (packages/indexer/src/attributes.ts): decode can't import the indexer. */
function lastCharBoundary(bytes: Uint8Array): number {
  for (let i = bytes.length - 1; i >= Math.max(0, bytes.length - 4); i--) {
    const b = bytes[i]!;
    if ((b & 0xc0) === 0x80) continue;
    const len = b < 0x80 ? 1 : b >= 0xf0 ? 4 : b >= 0xe0 ? 3 : 2;
    return i + len <= bytes.length ? bytes.length : i;
  }
  return bytes.length;
}

export type Loaded = {
  fixture: Fixture;
  /** Every record, in file order. */
  all: Member[];
  /** In the catalogue's scope (live, or created within its window): what Decode sees today. */
  current: Member[];
  /** Expired before the window: kept in the index's attribute table, outside the catalogue. */
  history: Member[];
  previews: ReadonlyMap<string, string | null>;
};

export function expand(fixture: Fixture): Loaded {
  const all: Member[] = [];
  const previews = new Map<string, string | null>();
  let n = 0;
  let salt = 0;
  for (const r of fixture.records) {
    salt++;
    const isHistory = r.age === "history";
    const status = r.status ?? (isHistory ? "expired" : "live");
    for (let i = 0; i < (r.count ?? 1); i++, n++) {
      const key = hash(n, 0);
      const created = isHistory ? HISTORY_START + n : INDEXED_BLOCK - 5_000 + n;
      const attrs = new Map(Object.entries(r.attrs).map(([name, [type, v]]) => {
        const raw = Array.isArray(v) ? v[i % v.length]! : v;
        const value = raw.replaceAll("{i}", String(i)).replaceAll("{hash}", hash(i, salt)).replace(/^\{wallet:(\d+)\}$/, (_, w) => wallet(Number(w)));
        return [name, { type, value }] as const;
      }));
      const bytes = r.payload !== undefined ? new TextEncoder().encode(JSON.stringify(r.payload))
        : r.binaryBytes ? Uint8Array.from({ length: r.binaryBytes }, (_, b) => (b * 37 + i + 0x80) % 256) : null;
      previews.set(key, bytes ? previewOf(bytes) : null);
      all.push({
        key, owner: wallet(r.owner), ...(r.creator !== undefined && r.creator !== r.owner && { creator: wallet(r.creator) }), status,
        createdAtBlock: created, updatedAtBlock: created, expiresAt: status === "live" ? INDEXED_BLOCK + 100_000 : created + 1_000,
        contentType: r.contentType ?? null, payloadBytes: bytes?.length ?? null, attrs,
      });
    }
  }
  const inScope = (m: Member) => m.status === "live" || m.createdAtBlock >= INDEXED_BLOCK - HISTORY_BLOCKS;
  return { fixture, all, current: all.filter(inScope), history: all.filter((m) => !inScope(m)), previews };
}

/** Decode as the indexer would build it from the fixture's current records (load generators: none). */
export function decodeOf(members: readonly Member[]) {
  const { datasets, membersById } = buildDatasets(members, { indexedBlock: INDEXED_BLOCK, busyOwners: new Set() });
  return assembleDecode({ datasets, membersById, resolve: () => null, indexedBlock: INDEXED_BLOCK });
}

/** History members folded as `schemaHistory` + `foldHistory` would return them from the index. */
export function historyOf(history: readonly Member[]): HistorySchema[] {
  const rows = new Map<string, { creator: string; schema: string; field: string; records: number }>();
  for (const m of history) {
    const schema = m.attrs.get("arkiv.schema")?.value;
    if (!schema) continue;
    for (const field of m.attrs.keys()) {
      const k = `${m.creator ?? m.owner}|${schema}|${field}`;
      const r = rows.get(k) ?? rows.set(k, { creator: (m.creator ?? m.owner).toLowerCase(), schema, field, records: 0 }).get(k)!;
      r.records++;
    }
  }
  return foldHistory([...rows.values()]);
}

/** Stage-2 evidence for every project in the fixture, as `loadNetworkEvidence` would gather it from the index. */
export function evidenceOf(l: Loaded, members: readonly Member[] = l.current): Map<string, ProjectEvidence> {
  const { datasets, membersById } = buildDatasets(members, { indexedBlock: INDEXED_BLOCK, busyOwners: new Set() });
  const projects = new Map([...Map.groupBy(datasets, projectId)].map(([id, list]) => [id, { label: list[0]!.project.label, isLabel: list[0]!.project.method === "label", datasets: list }]));
  return networkEvidence({ projects, membersById, preview: (k) => l.previews.get(k) ?? null, history: historyOf(l.history) });
}

/** Decode with the contextual stage, as `decodeAggregates` runs it. */
export function contextDecodeOf(l: Loaded, members: readonly Member[] = l.current) {
  const { datasets, membersById } = buildDatasets(members, { indexedBlock: INDEXED_BLOCK, busyOwners: new Set() });
  return assembleDecode({ datasets, membersById, resolve: () => null, indexedBlock: INDEXED_BLOCK, classify: contextClassifier(evidenceOf(l, members)).classify });
}

export function projectFor(projects: readonly DecodeProject[], match: FixtureProject["match"]): DecodeProject | undefined {
  return "owner" in match ? projects.find((p) => !p.isLabel && p.label === wallet(match.owner)) : projects.find((p) => p.isLabel && p.label === match.label);
}

export const fixtureFiles = () => readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
export const readFixture = (file: string): Fixture => JSON.parse(readFileSync(join(DIR, file), "utf8")) as Fixture;
export const fixtureText = (file: string) => readFileSync(join(DIR, file), "utf8");

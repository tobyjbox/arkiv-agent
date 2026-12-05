import { activeNetwork, withNetwork, busyOwners as readBusyOwners, catalogueAttributes, catalogueEntities, createBlocksSince, liveCounts, readCursor } from "@arkiv-agent/db";
import { buildDatasets, hourlySeries, type Member } from "./build.ts";
import { withInferredNames } from "./infer-name.ts";
import { readLedger, withPreviousNames } from "./previous-names.ts";
import type { Attr } from "./infer.ts";
import type { Catalogue } from "./types.ts";

/** History window that carries attributes in the index (T03 decodes 7 days). */
export const HISTORY_BLOCKS = 7 * 43_200;
/** High-volume owners, as in the indexer (packages/indexer/src/enrich.ts) and the db package. */
const BUSY_OWNER_CREATES = 5_000;
const I64_MAX = 2n ** 63n - 1n;
/** Rebuild at most this often; the UI polls every 5 s and shows the index block it is from. */
const MIN_REBUILD_MS = 10_000;
/** A stale read rebuilds this long after answering, once its response (up to ~9 MB of HTML) is out. */
const REBUILD_AFTER_MS = 1_000;
/** High-volume owners change slowly and the query scans a week of creates (~1.7 s): cache it. */
const BUSY_TTL_MS = 5 * 60_000;

/** The catalogue, with each dataset's records and the owners the build counted as load generators. */
export type Loaded = Catalogue & { membersById: Map<string, Member[]>; busyOwners: ReadonlySet<string> };
/** Per network: each has its own index (T04), and one network's catalogue must never answer for the other. */
type State = { cache: { at: number; value: Loaded } | null; isRebuilding: boolean; busy: { at: number; since: number; owners: Set<string> } | null };
type NetworkId = ReturnType<typeof activeNetwork>;
const states = new Map<NetworkId, State>();
const stateOf = (n: NetworkId) => states.get(n) ?? states.set(n, { cache: null, isRebuilding: false, busy: null }).get(n)!;

/**
 * The whole catalogue. The first call builds it; later calls return the last build at once and,
 * when it is over 10 s old, rebuild after the response (stale-while-revalidate).
 */
export function loadCatalogue({ refreshNow = false } = {}): Loaded {
  const network = activeNetwork();
  const s = stateOf(network);
  if (!s.cache || (refreshNow && Date.now() - s.cache.at > MIN_REBUILD_MS)) s.cache = stamped(build(s));
  else if (Date.now() - s.cache.at > MIN_REBUILD_MS && !s.isRebuilding) {
    const cached = s.cache;
    s.isRebuilding = true;
    // Not setImmediate: the page streams, so an immediate (synchronous, ~10 s on Rabdi) build held
    // back the very response that found the catalogue stale (T26). A second lets it finish first.
    setTimeout(() => withNetwork(network, () => {
      try {
        if (s.cache === cached) s.cache = stamped(build(s));
      } finally {
        s.isRebuilding = false;
      }
    }), REBUILD_AFTER_MS);
  }
  return s.cache.value;
}

/**
 * Timed from when the build ends: Rabdi's takes ~10 s, so timing from its start left every build
 * already 10 s old and the next request started another at once (T26: back-to-back rebuilds).
 */
const stamped = (value: Loaded) => ({ at: Date.now(), value });

function busyOwners(s: State, since: number): Set<string> {
  if (!s.busy || Date.now() - s.busy.at > BUSY_TTL_MS) s.busy = { at: Date.now(), since, owners: new Set(readBusyOwners(since, BUSY_OWNER_CREATES)) };
  return s.busy.owners;
}

function build(s: State): Loaded {
  const state = readCursor();
  const indexed = state?.indexedBlock ?? 0;
  const since = Math.max(0, indexed - HISTORY_BLOCKS);
  const rows = catalogueEntities(since);
  const attrs = new Map<string, Map<string, Attr>>();
  let previousKey: string | undefined;
  let fields: Map<string, Attr> | undefined;
  for (const [key, name, type, value, indexed] of catalogueAttributes(since)) {
    // SQLite normally returns an entity’s attributes together. Looking up a new key still works in any row order.
    if (key !== previousKey || !fields) {
      fields = attrs.get(key) ?? new Map();
      attrs.set(key, fields);
      previousKey = key;
    }
    fields.set(name, indexed ? { type: type as Attr["type"], value } : { type: type as Attr["type"], value, indexed: false });
  }
  const members: Member[] = rows.map((r) => ({
    key: r.key, owner: r.owner, status: r.status, createdAtBlock: Number(r.createdAtBlock), updatedAtBlock: Number(r.updatedAtBlock),
    expiresAt: r.expiresAt >= I64_MAX ? null : Number(r.expiresAt), contentType: r.contentType,
    payloadBytes: r.payloadBytes === null ? null : Number(r.payloadBytes), attrs: attrs.get(r.key) ?? new Map(),
  }));
  const busyOwnerSet = busyOwners(s, since);
  const { datasets, membersById } = buildDatasets(members, { indexedBlock: indexed, busyOwners: busyOwnerSet });
  withInferredNames(datasets);
  withPreviousNames(datasets, readLedger(), Date.now());

  const counts = liveCounts(busyOwnerSet, indexed);
  const recent = createBlocksSince(indexed - 24 * 1_800, busyOwnerSet);
  const hourlyWrites24h = hourlySeries(recent, indexed, 24);
  const value: Loaded = {
    summary: {
      indexedBlock: indexed, chainHead: state?.chainHead ?? 0,
      syncedAt: state ? new Date(state.syncedAtMs).toISOString() : null,
      datasets: datasets.filter((x) => !x.isLoadGenerator).length,
      projects: new Set(datasets.filter((x) => !x.isLoadGenerator).map((x) => x.project.label)).size,
      liveRecords: counts.live, undecodedLive: counts.undecoded,
      writes24h: hourlyWrites24h.reduce((a, b) => a + b, 0), hourlyWrites24h,
    },
    datasets, membersById, busyOwners: busyOwnerSet,
  };
  return value;
}

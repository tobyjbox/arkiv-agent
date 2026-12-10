import { activeNetwork, withNetwork, busyOwners as readBusyOwners, catalogueAttributes, catalogueAttributesByKeys, catalogueEntities, catalogueEntitiesStamped, createBlocksSince, type EntityRow, liveCounts, readCursor } from "@arkiv-agent/db";
import { buildDatasets, hourlySeries, type Member, type ReadBackCache } from "./build.ts";
import { withInferredNames } from "./infer-name.ts";
import { readLedger, withPreviousNames } from "./previous-names.ts";
import { loadSeedProfile, seedDatasets, withSeeded } from "./seed.ts";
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
type State = { cache: { at: number; value: Loaded } | null; isRebuilding: boolean; busy: { at: number; since: number; owners: Set<string> } | null; snap: Snapshot | null };
/** What the incremental refresh (T08) starts from: the last build's records with their row stamps, and its read-backs. */
type Snapshot = { members: Map<string, Member>; stamps: Map<string, string>; readBacks: ReadBackCache; busy: ReadonlySet<string> };
/** T08 (A42): refresh only what changed since the last build instead of rebuilding. On by default (T14, A45); `CATALOGUE_INCREMENTAL=0` turns it off. */
const isIncremental = () => process.env.CATALOGUE_INCREMENTAL !== "0";
type NetworkId = ReturnType<typeof activeNetwork>;
const states = new Map<NetworkId, State>();
const stateOf = (n: NetworkId) => states.get(n) ?? states.set(n, { cache: null, isRebuilding: false, busy: null, snap: null }).get(n)!;

/**
 * The whole catalogue. The first call builds it; later calls return the last build at once and,
 * when it is over 10 s old, rebuild after the response (stale-while-revalidate).
 */
export function loadCatalogue({ refreshNow = false } = {}): Loaded {
  const network = activeNetwork();
  const s = stateOf(network);
  if (!s.cache || (refreshNow && Date.now() - s.cache.at > MIN_REBUILD_MS)) s.cache = stamped(rebuild(s));
  else if (Date.now() - s.cache.at > MIN_REBUILD_MS && !s.isRebuilding) {
    const cached = s.cache;
    s.isRebuilding = true;
    // Not setImmediate: the page streams, so an immediate (synchronous, ~10 s on Rabdi) build held
    // back the very response that found the catalogue stale (T26). A second lets it finish first.
    setTimeout(() => withNetwork(network, () => {
      try {
        if (s.cache === cached) s.cache = stamped(rebuild(s));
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

/** For the equivalence harness and tests (T08): full builds and refreshes on one state of their own. */
export function catalogueBuilder() {
  const s: State = { cache: null, isRebuilding: false, busy: null, snap: null };
  return { full: () => build(s), refresh: () => (s.snap ? refresh(s, s.snap) : null) };
}

/** The next catalogue: refreshed from the last one when the flag is on and that can be exact, else a full build. */
function rebuild(s: State): Loaded {
  return (isIncremental() && s.snap && refresh(s, s.snap)) || build(s);
}

const memberOf = (r: EntityRow, attrs: Map<string, Attr>): Member => ({
  key: r.key, owner: r.owner, status: r.status, createdAtBlock: Number(r.createdAtBlock), updatedAtBlock: Number(r.updatedAtBlock),
  ...(r.creator === null ? {} : { creator: r.creator }),
  expiresAt: r.expiresAt >= I64_MAX ? null : Number(r.expiresAt), contentType: r.contentType,
  payloadBytes: r.payloadBytes === null ? null : Number(r.payloadBytes), attrs,
});

function groupAttributes(rows: Iterable<[string, string, string, string, 0 | 1]>): Map<string, Map<string, Attr>> {
  const attrs = new Map<string, Map<string, Attr>>();
  let previousKey: string | undefined;
  let fields: Map<string, Attr> | undefined;
  for (const [key, name, type, value, indexed] of rows) {
    // SQLite normally returns an entity’s attributes together. Looking up a new key still works in any row order.
    if (key !== previousKey || !fields) {
      fields = attrs.get(key) ?? new Map();
      attrs.set(key, fields);
      previousKey = key;
    }
    fields.set(name, indexed ? { type: type as Attr["type"], value } : { type: type as Attr["type"], value, indexed: false });
  }
  return attrs;
}

function build(s: State): Loaded {
  const state = readCursor();
  const since = Math.max(0, (state?.indexedBlock ?? 0) - HISTORY_BLOCKS);
  const rows = isIncremental() ? catalogueEntitiesStamped(since) : catalogueEntities(since);
  const attrs = groupAttributes(catalogueAttributes(since));
  const members = new Map(rows.map((r) => [r.key, memberOf(r, attrs.get(r.key) ?? new Map())]));
  return finish(s, state, members, stampsOf(rows), null);
}

const stampsOf = (rows: readonly EntityRow[]) => new Map(rows.flatMap((r) => ("stamp" in r ? [[r.key, r.stamp as string] as const] : [])));

/**
 * The catalogue from the last build's records (T08): re-reads the catalogue's entity rows (cheap) and only
 * the attributes of rows whose stamp moved or that entered the scope; drops rows that left it (expiry,
 * deletion, the history window moving). Exact without the change feed, so feed gaps, catch-up spans and
 * late decodes need no special case. Read-backs are reused where no changed record could reach them.
 * Null (a full build) when the load generators changed: they change how every record groups.
 */
function refresh(s: State, snap: Snapshot): Loaded | null {
  const state = readCursor();
  const since = Math.max(0, (state?.indexedBlock ?? 0) - HISTORY_BLOCKS);
  const busy = busyOwners(s, since);
  if (busy.size !== snap.busy.size || [...busy].some((o) => !snap.busy.has(o))) return null;
  const rows = catalogueEntitiesStamped(since);
  const changed: Member[] = [];
  const stale = rows.filter((r) => snap.stamps.get(r.key) !== r.stamp);
  const attrs = groupAttributes(catalogueAttributesByKeys(stale.map((r) => r.key)));
  const fresh = new Map(stale.map((r) => [r.key, memberOf(r, attrs.get(r.key) ?? new Map())]));
  const members = new Map<string, Member>();
  for (const r of rows) {
    const m = fresh.get(r.key);
    if (m) {
      const old = snap.members.get(r.key);
      if (old) changed.push(old);
      changed.push(m);
    }
    members.set(r.key, m ?? snap.members.get(r.key)!);
  }
  for (const [k, m] of snap.members) if (!members.has(k)) changed.push(m);
  return finish(s, state, members, stampsOf(rows), { readBacks: snap.readBacks, changed });
}

/** The rest of a build, shared by both paths: datasets, names and the page totals; keeps the snapshot. */
function finish(s: State, state: ReturnType<typeof readCursor>, byKey: Map<string, Member>, stamps: Map<string, string>, reuse: { readBacks: ReadBackCache; changed: Member[] } | null): Loaded {
  const indexed = state?.indexedBlock ?? 0;
  const since = Math.max(0, indexed - HISTORY_BLOCKS);
  const busyOwnerSet = busyOwners(s, since);
  const { datasets, membersById, readBacks } = buildDatasets([...byKey.values()], { indexedBlock: indexed, busyOwners: busyOwnerSet }, reuse ?? undefined);
  // Genesis-seeded networks (T06): the seed profile's datasets, whose records the index does not hold.
  // Only such a network has a profile file (packages/indexer/src/seed), so the others are unchanged.
  const profile = loadSeedProfile(activeNetwork());
  const seeded = profile ? seedDatasets(profile) : [];
  withSeeded(datasets, seeded);
  for (const d of seeded) if (!membersById.has(d.id)) membersById.set(d.id, []);
  withInferredNames(datasets);
  withPreviousNames(datasets, readLedger(), Date.now());
  s.snap = isIncremental() ? { members: byKey, stamps, readBacks, busy: busyOwnerSet } : null;

  const counts = liveCounts(busyOwnerSet, indexed);
  const recent = createBlocksSince(indexed - 24 * 1_800, busyOwnerSet);
  const hourlyWrites24h = hourlySeries(recent, indexed, 24);
  const value: Loaded = {
    summary: {
      indexedBlock: indexed, chainHead: state?.chainHead ?? 0,
      syncedAt: state ? new Date(state.syncedAtMs).toISOString() : null,
      datasets: datasets.filter((x) => !x.isLoadGenerator).length,
      projects: new Set(datasets.filter((x) => !x.isLoadGenerator).map((x) => x.project.label)).size,
      liveRecords: counts.live + seeded.reduce((n, d) => n + (d.seeded?.records ?? 0), 0), undecodedLive: counts.undecoded,
      writes24h: hourlyWrites24h.reduce((a, b) => a + b, 0), hourlyWrites24h,
    },
    datasets, membersById, busyOwners: busyOwnerSet,
  };
  return value;
}

import { BUSY_OWNER_CREATES, DECODE_GRACE_BLOCKS } from "./entities.ts";
import type { Prisma } from "./prisma.ts";

/** Feed rows kept behind the indexed block (~1 h of 2 s blocks); older cursors get `reset`. */
export const FEED_WINDOW_BLOCKS = 1_800n;
/** Above this many changes since a cursor, the client should re-render instead of animating. */
export const FEED_MAX_CHANGES = 2_000;
/** "Index N blocks behind" shows above this lag (30 s of 2 s blocks). */
export const LAG_WARN_BLOCKS = 15n;

/**
 * `decoded`: an entity's attributes arrived (they are decoded after its block is indexed), at its last
 * write's block. `decoded-late`: the same for a record last written before the feed window, at the block
 * it was decoded (a backlog or re-decode). `decoded-late-batch`: one row standing for many late decodes in
 * one decoder batch. `caught-up`: one row standing for a catch-up span older than the feed window, whose
 * changes are not listed one by one (T15).
 */
export type ChangeKind = "created" | "patched" | "extended" | "transferred" | "deleted" | "expired" | "decoded" | "decoded-late" | "decoded-late-batch" | "caught-up";

/** Late decodes in one decoder batch above this are announced as one `decoded-late-batch` row. */
export const LATE_DECODE_ROWS_MAX = 50;

// Summary rows carry their numbers in `entityKey` (the table has no other free column):
// `caught-up` is `<from>..<to>:<changes>`, `decoded-late-batch` is `<records>:<first key>`.
export const caughtUpKey = (from: bigint, to: bigint, changes: number) => `${from}..${to}:${changes}`;
export const lateBatchKey = (records: number, firstKey: string) => `${records}:${firstKey}`;

/** A summary row's numbers, from its `entityKey`; null for a row about one record. */
export function parseSummary(kind: string, entityKey: string): { count: number; fromBlock?: string; toBlock?: string } | null {
  if (kind === "caught-up") {
    const m = /^(\d+)\.\.(\d+):(\d+)$/.exec(entityKey);
    return m ? { fromBlock: m[1]!, toBlock: m[2]!, count: Number(m[3]) } : null;
  }
  if (kind === "decoded-late-batch") {
    const m = /^(\d+):/.exec(entityKey);
    return m ? { count: Number(m[1]) } : null;
  }
  return null;
}

export type FeedResponse = {
  /** Opaque: pass it back as `since`. The sequence number of the last change returned. */
  cursor: string;
  indexedBlock: string;
  chainHead: string;
  lagBlocks: string;
  isBehind: boolean;
  syncedAt: string | null;
  liveCount: number;
  /** Live records whose attributes aren't decoded yet (the catalogue's decode progress bar, design/07). */
  undecodedLive: number;
  /** True when `since` is missing, older than the feed window, or too much changed: refetch page data. */
  reset: boolean;
  /** Summary rows (`caught-up`, `decoded-late-batch`) have an empty key and owner, and carry `count`
   * (changes or records it stands for) and, for a catch-up, the block span. */
  changes: { seq: number; block: string; kind: ChangeKind; entityKey: string; owner: string; count?: number; fromBlock?: string; toBlock?: string }[];
};

/** The decoder's history window (7 days of 2 s blocks), over which load generators are counted. */
const DECODE_HISTORY_BLOCKS = 7n * 43_200n;
/** Finding load generators scans a week of creates, so the feed (polled every 5 s) reuses it for a minute. */
const BUSY_TTL_MS = 60_000;
const busyByClient = new WeakMap<Prisma, { at: number; owners: string[] }>();

async function busyOwners(prisma: Prisma, indexed: bigint): Promise<string[]> {
  let busy = busyByClient.get(prisma);
  if (!busy || Date.now() - busy.at > BUSY_TTL_MS) {
    const since = indexed > DECODE_HISTORY_BLOCKS ? indexed - DECODE_HISTORY_BLOCKS : 0n;
    const rows = await prisma.entity.groupBy({
      by: ["owner"], where: { createdAtBlock: { gte: since } }, having: { owner: { _count: { gt: BUSY_OWNER_CREATES } } },
    });
    busy = { at: Date.now(), owners: rows.map((r) => r.owner) };
    busyByClient.set(prisma, busy);
  }
  return busy.owners;
}

/** Changes after cursor `since`, plus the numbers every page header needs. */
export async function readFeed(prisma: Prisma, since: number | null): Promise<FeedResponse> {
  const state = await prisma.syncState.findUnique({ where: { id: 1 } });
  const indexedBlock = state?.indexedBlock ?? 0n;
  const owners = await busyOwners(prisma, indexedBlock);
  const [liveCount, undecodedLive, bounds] = await Promise.all([
    prisma.entity.count({ where: { status: "live" } }),
    // Only what the decoder will get to (it samples load generators 1 in 16, decode-store.ts), past the grace period.
    prisma.entity.count({ where: {
      status: "live", decodedBlock: null, createdAtBlock: { lte: indexedBlock - BigInt(DECODE_GRACE_BLOCKS) },
      ...(owners.length ? { OR: [{ key: { endsWith: "0" } }, { owner: { notIn: owners } }] } : {}),
    } }),
    prisma.change.aggregate({ _min: { seq: true }, _max: { seq: true } }),
  ]);
  const indexed = state?.indexedBlock ?? 0n;
  const head = state?.chainHead ?? 0n;
  const lag = head > indexed ? head - indexed : 0n;
  const maxSeq = bounds._max.seq ?? 0;
  const base = {
    indexedBlock: indexed.toString(), chainHead: head.toString(), lagBlocks: lag.toString(), isBehind: lag > LAG_WARN_BLOCKS,
    syncedAt: state ? new Date(Number(state.syncedAtMs)).toISOString() : null, liveCount, undecodedLive,
  };
  const reset = { ...base, cursor: String(maxSeq), reset: true, changes: [] };
  if (since === null || since > maxSeq) return reset;
  if (since === maxSeq) return { ...base, cursor: String(maxSeq), reset: false, changes: [] };
  if (since < (bounds._min.seq ?? 0) - 1) return reset;

  const rows = await prisma.change.findMany({ where: { seq: { gt: since } }, orderBy: { seq: "asc" }, take: FEED_MAX_CHANGES + 1 });
  if (rows.length > FEED_MAX_CHANGES) return reset;
  return {
    ...base, cursor: String(rows.at(-1)?.seq ?? since), reset: false,
    changes: rows.map((r) => {
      const change = { seq: r.seq, block: r.block.toString(), kind: r.kind as ChangeKind, entityKey: r.entityKey, owner: r.owner };
      const summary = parseSummary(r.kind, r.entityKey);
      return summary ? { ...change, entityKey: "", owner: "", ...summary } : change;
    }),
  };
}

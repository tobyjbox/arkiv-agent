import type { NetworkId } from "@arkiv-agent/core";
import { activeNetwork, databasePath } from "./path.ts";
import { readDb } from "./read.ts";
import { indexStatus } from "./status.ts";

/**
 * How much of a network's history its index holds. `loading`: the first build is still walking
 * forward from `oldestBlock`; `percent` is blocks indexed over the chain head at the last sync,
 * rounded down. For the block range itself (the history banner), read `readCursor(readDb(network))`.
 */
export type HistoryStatus =
  | { state: "complete" }
  | { state: "loading"; percent: number; oldestBlock: bigint }
  | { state: "not-built" };

type Row = { indexedBlock: bigint; chainHead: bigint; historyCompleteAtMs: bigint | null };

/** The history state for a stored cursor (null: no cursor yet). Pure, for tests. */
export function historyFromCursor(row: Row | null): HistoryStatus {
  if (!row) return { state: "not-built" };
  if (row.historyCompleteAtMs !== null) return { state: "complete" };
  const percent = row.chainHead > 0n ? Number((row.indexedBlock * 100n) / row.chainHead) : 0;
  // The index always starts at genesis: every network's history is walked from block 0.
  return { state: "loading", percent: Math.min(99, percent), oldestBlock: 0n };
}

/** A network's history state, read from its index without creating it (A09 contract with the app). */
export function historyStatus(network: NetworkId = activeNetwork()): HistoryStatus {
  if (indexStatus(databasePath(network)) !== "ready") return { state: "not-built" };
  const db = readDb(network);
  const read = (sql: string) => (db.prepare(sql).safeIntegers().get() as Row | undefined) ?? null;
  try {
    return historyFromCursor(read(`SELECT indexedBlock, chainHead, historyCompleteAtMs FROM "SyncState" WHERE id = 1`));
  } catch (error) {
    // An index from before this column, not yet migrated by `pnpm index`: the migration marks it complete.
    if (!(error instanceof Error && /no such column/.test(error.message))) throw error;
    const row = read(`SELECT indexedBlock, chainHead, CASE WHEN indexedBlock > 0 THEN syncedAtMs END AS historyCompleteAtMs FROM "SyncState" WHERE id = 1`);
    return historyFromCursor(row);
  }
}

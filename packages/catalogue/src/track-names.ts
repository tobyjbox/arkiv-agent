// The indexer's side of "previously shown as" (T37): after each sync, update the ledger of inferred names
// (previous-names.ts) from the current catalogue. Only on a caught-up index with all history loaded: a
// fresh build walking history would see wallets before their labels and invent transitions.
import { activeNetwork, historyStatus, readCursor, type Sqlite, writeAggregates } from "@arkiv-agent/db";
import { loadCatalogue } from "./load.ts";
import { LEDGER_KEY, nextLedger, readLedger } from "./previous-names.ts";

/** Behind the chain head by more than this (5 minutes of 2 s blocks), the index is still catching up. */
export const CAUGHT_UP_BLOCKS = 150;

/** Safe to compare names: all history loaded and the index at the chain head (else transitions are invented). */
export const isCaughtUp = (c: { indexedBlock: number; chainHead: number } | null, history: { state: string }) =>
  c !== null && history.state === "complete" && c.chainHead - c.indexedBlock <= CAUGHT_UP_BLOCKS;

export function trackInferredNames(db: Sqlite, nowMs = Date.now()): "skipped" | "unchanged" | "written" {
  const c = readCursor(db);
  if (!isCaughtUp(c, historyStatus(activeNetwork())) || !c) return "skipped";
  const { datasets, membersById } = loadCatalogue();
  const next = nextLedger(readLedger(db), datasets, membersById, nowMs);
  if (!next) return "unchanged";
  writeAggregates([[LEDGER_KEY, next]], c.indexedBlock, db);
  return "written";
}

import { trackInferredNames } from "@arkiv-agent/catalogue";
import { costAggregates } from "@arkiv-agent/cost";
import { decodeAggregates, refreshHistory } from "@arkiv-agent/decode";
import { openSqlite, readCursor, setDefaultNetwork, type Sqlite, writeAggregates } from "@arkiv-agent/db";
import { pulseAggregates } from "@arkiv-agent/pulse";
import { cliNetwork } from "./setup.ts";

/**
 * Computes the Insights, Financials and Arkiv-Decode results and stores them; the pages only read them. Takes a few
 * seconds, as it reads all of history. The fee model is refitted only when receipts were added.
 */
export function storeAggregates(db: Sqlite): { indexedBlock: number; seconds: string } {
  const started = performance.now();
  const indexedBlock = readCursor(db)?.indexedBlock ?? 0;
  // "Previously shown as" ledger (T37): compared against the catalogue each run; the next build shows it.
  trackInferredNames(db);
  writeAggregates([...pulseAggregates(), ...costAggregates(), ...decodeAggregates()], indexedBlock, db);
  // Classification history (S3): read after the store, at most every 15 minutes, so its ~1.3 s on Rabdi
  // never delays the aggregates; the next run classifies with it.
  const history = refreshHistory();
  if (history) writeAggregates([history], indexedBlock, db);
  return { indexedBlock, seconds: ((performance.now() - started) / 1000).toFixed(1) };
}

/**
 * `pnpm aggregates [--network <id>]`: the chosen network's index, for both the file written and the
 * history the results are computed from (T06 Q1: it used the process default whatever the flag said).
 */
export function aggregatesCommand(argv = process.argv): string {
  const network = cliNetwork(argv) as Exclude<ReturnType<typeof cliNetwork>, "both">;
  setDefaultNetwork(network);
  const r = storeAggregates(openSqlite());
  return `stored the ${network} Insights and Financials results for block ${r.indexedBlock} in ${r.seconds}s`;
}

/** For commands that don't migrate: says what to do when the table isn't there yet. */
export const missingTable = (error: unknown) =>
  error instanceof Error && /no such table: Aggregate/.test(error.message) ? "The index has no Aggregate table yet: run pnpm index once to add it." : null;

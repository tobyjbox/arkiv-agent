// `pnpm aggregates [--network <id>]`: computes and stores the Insights and Financials results now, without syncing.
// The indexer does this itself (after `pnpm index`, and every 30 s with --watch); this is for when it
// isn't running. Safe beside it.
import { aggregatesCommand, missingTable } from "./aggregates.ts";

try {
  console.log(aggregatesCommand());
} catch (error) {
  console.error(missingTable(error) ?? error);
  process.exitCode = 1;
}

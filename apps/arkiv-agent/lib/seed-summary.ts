import { readDb } from "@arkiv-agent/db";
import type { NetworkId } from "./network";
import { isSummary, type SeedView } from "./summary-copy";

/**
 * The seeded summary of a genesis-seeded network, as the shell, Insights, Financials and Ask read it
 * (T12). T06 owns the profile file and replaces `seedSummary`'s body: return null while no import has
 * started, "importing" with records summarised so far and the total at the pinned block, and "built"
 * with the exact seeded record count (the sum of the profile's `DatasetProfile.records`, T05 shape)
 * and the pinned block. Per-dataset figures stay in T06's catalogue data source and carry `exact` or
 * `sample` (`Figure` in summary-copy.ts).
 */
export type SeedSummary =
  | { state: "importing"; done: number; total: number; asOfBlock: number }
  | { state: "built"; seeded: number; asOfBlock: number };

export function seedSummary(_network: NetworkId): SeedSummary | null {
  return null; // T06: read the profile file.
}

/** Written records the events index holds: every record a transaction created, live or not (exact). */
export function writtenCount(network: NetworkId): number | null {
  try {
    return readDb(network).prepare(`SELECT COUNT(*) FROM "Entity"`).pluck().get() as number;
  } catch {
    return null; // no index yet: the page shows 08's "not built" panel
  }
}

/** What the client gets (`useNetwork().seed`): null on networks that aren't in summary form. */
export function seedView(network: NetworkId, summary = seedSummary(network), written = isSummary(network) ? writtenCount(network) : null): SeedView | null {
  if (!isSummary(network)) return null;
  if (!summary) return { state: "missing", written };
  return { ...summary, written };
}

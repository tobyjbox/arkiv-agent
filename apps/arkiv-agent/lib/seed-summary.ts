import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadSeedProfile } from "@arkiv-agent/catalogue";
import { readDb, seedDir } from "@arkiv-agent/db";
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

export function seedSummary(network: NetworkId): SeedSummary | null {
  const profile = loadSeedProfile(network);
  if (profile?.partial) return { state: "importing", done: profile.partial.done, total: Math.max(profile.partial.total ?? 0, profile.partial.done), asOfBlock: Number(profile.block) };
  if (profile) return { state: "built", seeded: profile.datasets.reduce((n, d) => n + d.records, 0), asOfBlock: Number(profile.block) };
  const run = runProgress(network);
  return run ? { state: "importing", done: run.done, total: Math.max(run.total ?? 0, run.done), asOfBlock: Number(run.block) } : null;
}

/** A seed run's progress file (packages/indexer/src/seed/run.ts `SeedRunProgress`), re-read when it changes. */
type RunProgress = { block: string; total: number | null; done: number };
const progress = new Map<string, { mtimeMs: number; value: RunProgress | null }>();
function runProgress(network: NetworkId): RunProgress | null {
  const path = join(seedDir(network), "seed-run-progress.json");
  if (!existsSync(path)) return null;
  const mtimeMs = statSync(path).mtimeMs;
  const hit = progress.get(path);
  if (hit?.mtimeMs === mtimeMs) return hit.value;
  let value: RunProgress | null;
  try {
    value = JSON.parse(readFileSync(path, "utf8")) as RunProgress;
  } catch {
    value = hit?.value ?? null; // caught mid-write: keep the last reading
  }
  progress.set(path, { mtimeMs, value });
  return value;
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

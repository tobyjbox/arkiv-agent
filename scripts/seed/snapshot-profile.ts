// Preview of a seed run still going (T06, A54): copies its facet table and writes a profile from its
// saved state into another directory, marked `partial`, so an app pointed there (ARKIV_SEED_DIR) shows
// what has been read so far. Reads the run's files only; the running profiler is not touched.
// Usage (from packages/indexer): pnpm exec tsx ../../scripts/seed/snapshot-profile.ts sorbet <run dir> <preview seed dir>
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createArkivClient } from "../../packages/core/src/index.ts";
import { openSqlite } from "../../packages/db/src/index.ts";
import { createProfiler } from "../../packages/indexer/src/seed/profile.ts";
import { FACET_INDEX_SQL } from "../../packages/indexer/src/seed/facets.ts";
import { FACET_FILE, finishProfile, PROFILE_FILE } from "../../packages/indexer/src/seed/run.ts";

const [network, runDir, outDir] = process.argv.slice(2);
if (network !== "sorbet" || !runDir || !outDir) throw new Error("usage: snapshot-profile.ts sorbet <run dir> <preview seed dir>");
const dir = join(outDir, network);
mkdirSync(dir, { recursive: true });

const state = JSON.parse(readFileSync(join(runDir, "seed-run-state.json"), "utf8"));
const profilers = new Map(Object.entries(state.profilers).map(([kind, snap]) => [kind, createProfiler(1, snap as never)]));
let done = 0;
for (const p of profilers.values()) for (const d of p.result()) done += d.records;

const src = openSqlite(join(runDir, FACET_FILE)); // WAL: reads beside the running writer
await src.backup(join(dir, `${FACET_FILE}.tmp`));
src.close();
const copy = openSqlite(join(dir, `${FACET_FILE}.tmp`));
copy.exec(FACET_INDEX_SQL);
copy.pragma("wal_checkpoint(TRUNCATE)");
copy.pragma("journal_mode = DELETE");
copy.close();
renameSync(join(dir, `${FACET_FILE}.tmp`), join(dir, FACET_FILE));

const file = await finishProfile(createArkivClient("sorbet", { retryCount: 2 }), "sorbet", profilers,
  { block: state.block, seconds: state.seconds, pages: state.pages, partitions: state.partitions.length, readers: 8 },
  { refTargets: 20, payloadKeys: 20, log: (l) => console.error(JSON.stringify(l)) });
file.partial = { done, total: state.total ?? null };
writeFileSync(join(dir, `${PROFILE_FILE}.tmp`), JSON.stringify(file));
renameSync(join(dir, `${PROFILE_FILE}.tmp`), join(dir, PROFILE_FILE));
console.log(JSON.stringify({ done, total: state.total, datasets: file.datasets.length, edges: file.edges?.length ?? null }));

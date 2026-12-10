// Full seed profile of a genesis-seeded network (T06; docs/sorbet-size-spike.md). Resumable: run it
// again with the same output directory to carry on. Writes seed-profile.json and seed-facets.db there.
// Usage (from packages/indexer): pnpm exec tsx ../../scripts/seed/profile-network.ts sorbet <outDir> [readers]
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { createArkivClient } from "../../packages/core/src/index.ts";
import { runSeedProfile } from "../../packages/indexer/src/seed/run.ts";

const [network, outDir, readers] = process.argv.slice(2);
if (network !== "sorbet" || !outDir) throw new Error("usage: profile-network.ts sorbet <outDir> [readers]");
const log = (line: object) => { const s = JSON.stringify({ at: new Date().toISOString(), ...line }); console.log(s); appendFileSync(join(outDir, "seed-run.log"), `${s}\n`); };
const file = await runSeedProfile(createArkivClient("sorbet", { retryCount: 2 }), "sorbet", outDir, { readers: Number(readers ?? 8), log });
log({ event: "finished", ...file.run, datasets: file.datasets.map((d) => [d.kind, d.records]) });

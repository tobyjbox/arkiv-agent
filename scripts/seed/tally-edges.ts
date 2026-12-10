// Adds record-link edges to an existing seed profile (T06/T11), e.g. one made before runs traced links.
// Usage (from packages/indexer): pnpm exec tsx ../../scripts/seed/tally-edges.ts sorbet <dir with seed-profile.json>
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SeedProfileFile } from "../../packages/catalogue/src/seed.ts";
import { createArkivClient } from "../../packages/core/src/index.ts";
import { tallySeedEdges } from "../../packages/indexer/src/seed/targets.ts";

const [network, dir] = process.argv.slice(2);
if (network !== "sorbet" || !dir) throw new Error("usage: tally-edges.ts sorbet <dir>");
const path = join(dir, "seed-profile.json");
const file = JSON.parse(readFileSync(path, "utf8")) as SeedProfileFile;
file.edges = await tallySeedEdges(createArkivClient("sorbet", { retryCount: 2 }), "sorbet", file);
writeFileSync(`${path}.tmp`, JSON.stringify(file));
renameSync(`${path}.tmp`, path);
console.log(JSON.stringify(file.edges));

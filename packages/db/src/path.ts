import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import type { NetworkId } from "@arkiv-agent/core";

/** The pnpm workspace root, found by walking up from the current directory. */
export function repoRoot(from = process.cwd()): string {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    if (dirname(dir) === dir) throw new Error(`No pnpm-workspace.yaml above ${from}`);
  }
}

/**
 * One index per network, each its own SQLite file. Tiramisu keeps the path it always had, so an
 * existing index works without a rebuild; Rabdi and Sorbet get their own files and env vars.
 */
export const DATABASE_ENV: Readonly<Record<NetworkId, { env: string; file: string }>> = {
  tiramisu: { env: "DATABASE_URL", file: "file:./data/arkiv-agent.db" },
  rabdi: { env: "DATABASE_URL_RABDI", file: "file:./data/arkiv-agent-rabdi.db" },
  sorbet: { env: "DATABASE_URL_SORBET", file: "file:./data/arkiv-agent-sorbet.db" },
};

// Which index a call without an explicit network reads: a scope set by `withNetwork` (per request in
// the app), else the process default (`setDefaultNetwork`, the indexer's `--network`), else Tiramisu,
// which is what every reader meant before networks existed. The app sets no default (null), so a read
// outside any scope throws instead of silently reading Tiramisu on a Rabdi page (T07 L1).
const scope = new AsyncLocalStorage<NetworkId>();
let processDefault: NetworkId | null = "tiramisu";

export const setDefaultNetwork = (network: NetworkId | null) => { processDefault = network; };
export const withNetwork = <T>(network: NetworkId, fn: () => T): T => scope.run(network, fn);
export function activeNetwork(): NetworkId {
  const network = scope.getStore() ?? processDefault;
  if (network === null) throw new Error("Index read outside a network scope: wrap it in withNetwork (the app's onIndex, onPageIndex or onRequestIndex).");
  return network;
}

let root: string | null = null;

/** Absolute SQLite path for a network's index: its env var (`file:` path, relative to the repo root) or its default file. */
export function databasePath(network: NetworkId = activeNetwork()): string {
  // Once per process: readers call this on every query (`readDb()` defaults).
  if (!root) {
    root = repoRoot();
    try {
      process.loadEnvFile(join(root, ".env"));
    } catch {
      // no .env: defaults apply
    }
  }
  const { env, file } = DATABASE_ENV[network];
  const raw = (process.env[env] ?? file).replace(/^file:/, "");
  return raw === ":memory:" || isAbsolute(raw) ? raw : join(root, raw);
}

export const databaseUrl = (network: NetworkId = activeNetwork()) => `file:${databasePath(network)}`;

/**
 * Where a genesis-seeded network's seed profile lives (T06): `<dir>/<network>/seed-profile.json` and
 * `seed-facets.db`, with `<dir>` from `ARKIV_SEED_DIR` (relative to the repo root) or `data/seed`.
 */
export function seedDir(network: NetworkId = activeNetwork()): string {
  databasePath(network); // loads .env and the root once
  const raw = process.env.ARKIV_SEED_DIR ?? "data/seed";
  return join(isAbsolute(raw) ? raw : join(root!, raw), network);
}

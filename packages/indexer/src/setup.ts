// Per-network wiring for the indexer commands: which network (`--network`, else ARKIV_NETWORK, else
// Rabdi), where its events come from, and how calldata and current state are read.
import { createArkivClient, createSdk08Client, NETWORKS, type NetworkId, type RabdiClient, networkFromEnv, parseNetwork, redactKeys } from "@arkiv-agent/core";
import type { Hex } from "viem";
import type { AttrFormat } from "./abi.ts";
import { stateFromSdk } from "./attributes.ts";
import { type CurrentSource, type InputSource, rateLimited } from "./enrich.ts";
import { createLanes, type LaneSpec, retryAfterMs } from "./lanes.ts";
import { type ChainReader, rabdiReader, tiramisuReader } from "./reader.ts";
import { type BlockReader, WALK_BATCH } from "./walk.ts";

/** `--network <id>` from argv (`both` where the command allows it), else ARKIV_NETWORK, else Rabdi. */
export function cliNetwork(argv = process.argv, allowBoth = false): NetworkId | "both" {
  const i = argv.indexOf("--network");
  if (i === -1) return networkFromEnv();
  const raw = argv[i + 1];
  if (allowBoth && raw === "both") return "both";
  const id = parseNetwork(raw);
  if (!id) throw new Error(`--network must be one of ${Object.keys(NETWORKS).join(", ")}${allowBoth ? ", both" : ""} (got "${String(raw).slice(0, 40)}")`);
  return id;
}

export type IndexerSetup = { reader: ChainReader; input: InputSource; current?: CurrentSource; format: AttrFormat; rate: string };

const envNumber = (name: string, fallback: number) => Number(process.env[name]) || fallback;

/** A network read through `eth_getLogs` at any age (Tiramisu, Sorbet): one SDK 0.8 client, current state from `getEntity`. */
function logs(id: NetworkId): IndexerSetup {
  const network = NETWORKS[id];
  const client = createSdk08Client(id);
  // Public RPC allows 600 requests/min; leave headroom for sync. Raise with an access key.
  const rps = envNumber("ARKIV_RPS", process.env[network.env.key]?.trim() ? 25 : 8);
  return {
    reader: tiramisuReader(network, client),
    input: rateLimited(async (hash: Hex) => (await client.getTransaction({ hash })).input, rps),
    current: rateLimited(async (key: Hex) => {
      const entity = await client.getEntity(key).catch(() => null);
      return entity ? stateFromSdk(entity as Parameters<typeof stateFromSdk>[0]) : null;
    }, rps),
    format: network.attrFormat,
    rate: `${rps} req/s`,
  };
}

/**
 * Rabdi (A11): the keyed endpoint (400 calls/s) and the public one (150 calls/s) in parallel, each
 * with its own budget and `Retry-After` back-off; without a key, the public one alone. No current-state
 * reads: SDK 1.0 `getEntity` rows differ from 0.8's, so heavily patched entities keep their create's attributes.
 */
function rabdi(): IndexerSetup {
  const network = NETWORKS.rabdi;
  const hasKey = Boolean(process.env[network.env.key]?.trim());
  const quotaSeen = new Map<string, number>();
  const client = (name: string, env: NodeJS.ProcessEnv) => createArkivClient("rabdi", {
    env, batch: WALK_BATCH,
    onResponse: (response) => {
      if (response.status === 429) lanes.pause(name, retryAfterMs(response.headers.get("retry-after")));
      const used = Number(response.headers.get("arkiv-quota-used-percent"));
      const step = Math.floor(used / 10) * 10;
      if (used >= 50 && step > (quotaSeen.get(name) ?? 0)) {
        quotaSeen.set(name, step);
        console.warn(`rabdi ${name}: access-key quota ${used}% used (Arkiv-Quota-Used-Percent)`);
      }
    },
  });
  const specs: LaneSpec<RabdiClient>[] = [
    ...(hasKey ? [{ name: "keyed", client: client("keyed", process.env), perSecond: envNumber("ARKIV_RABDI_KEYED_RPS", 400) }] : []),
    { name: "public", client: client("public", { ...process.env, [network.env.key]: undefined }), perSecond: envNumber("ARKIV_RABDI_PUBLIC_RPS", 150) },
  ];
  const lanes = createLanes(specs);
  // The tail's getLogs fails fast outside the hot window and then walks: no viem retries on that error.
  const tail = createArkivClient("rabdi", { retryCount: 1 });
  return {
    reader: rabdiReader(network, tail, lanes as unknown as Parameters<typeof rabdiReader>[2]),
    input: (hash) => lanes.run(1, async (c) => (await c.getTransaction({ hash })).input),
    format: network.attrFormat,
    rate: `${lanes.perSecond} calls/s over ${lanes.names.join(" + ")}`,
  };
}

export const indexerSetup = (network: NetworkId): IndexerSetup => (NETWORKS[network].history === "walk" ? rabdi() : logs(network));

/** For error output: never print an access key. */
export const safeMessage = (error: unknown) => redactKeys(error instanceof Error ? error.message : String(error));

// `pnpm index:verify`: does the index match the chain? Read-only, so it runs beside `pnpm index
// --watch`. Compares the live count with arkiv_getEntityCount, and with `--attrs N` spot-checks the
// names, types and values of N decoded live entities against getEntity (this spends the anonymous
// `arkiv_query` budget). Values are normalized as the indexer stores them (addresses lowercased).
// `--network <id>` picks the index; `--attrs` needs an SDK 0.8 node (SDK 1.0 `getEntity` rows differ).
import { attempt, createArkivClient, entityCount, NETWORKS, type TiramisuClient } from "@arkiv-agent/core";
import { countAliveAt, createIndexStore, databasePath, entityAttributes, openSqlite, sampleDecodedKeys, setDefaultNetwork } from "@arkiv-agent/db";
import type { Hex } from "viem";
import { attributeDiff } from "./attributes.ts";
import { cliNetwork } from "./setup.ts";

const network = cliNetwork() as Exclude<ReturnType<typeof cliNetwork>, "both">;
setDefaultNetwork(network);
const client = createArkivClient(network);
const db = openSqlite(databasePath(network));
const indexed = createIndexStore(db).readState()?.indexedBlock ?? 0n;
const [counted, head] = await Promise.all([entityCount(client), client.getBlockNumber()]);
if (!counted.ok) throw new Error(`arkiv_getEntityCount failed: ${counted.error.message}`);
const chainCount = Number(counted.value);
const indexLive = countAliveAt(indexed, db);
const diff = indexLive - chainCount;
console.log(`chain arkiv_getEntityCount ${chainCount} at head ${head}; index live ${indexLive} at block ${indexed} (${head - indexed} behind)`);
if (NETWORKS[network].genesisSeeded) {
  // The node's count includes the records seeded at genesis: no events, so never in this index (docs/sorbet-spike.md).
  console.log(`difference ${diff}: ${NETWORKS[network].name}'s count includes its genesis-seeded records, which have no events and aren't in an events index; compare written records with the explorer instead`);
} else console.log(`difference ${diff} (${((Math.abs(diff) / chainCount) * 100).toFixed(3)}%); expected within the ~${(head - indexed) * 3n} writes/expiries of the lag`);
if (head - indexed > 30n) console.log("the index is behind: run `pnpm index` (or keep `pnpm index --watch` running) and verify again");

const sample = Number(process.argv[process.argv.indexOf("--attrs") + 1] ?? 0);
if (process.argv.includes("--attrs") && sample > 0 && NETWORKS[network].sdk !== "0.8") {
  console.log("--attrs compares with SDK 0.8 getEntity rows: not on an SDK 1.0 network");
} else if (process.argv.includes("--attrs") && sample > 0) {
  const keys = sampleDecodedKeys(sample, db) as Hex[];
  let matched = 0;
  for (const key of keys) {
    const r = await attempt(() => (client as TiramisuClient).getEntity(key));
    if (!r.ok) { console.log(`  ${key.slice(0, 12)}… getEntity failed: ${r.error.message.slice(0, 100)}`); continue; }
    const { chainOnly, indexOnly } = attributeDiff(r.value as Parameters<typeof attributeDiff>[0], entityAttributes(key, db));
    const isSame = chainOnly.length === 0 && indexOnly.length === 0;
    matched += isSame ? 1 : 0;
    console.log(`  ${key.slice(0, 12)}… ${isSame ? "match" : `MISMATCH chain only [${chainOnly}] index only [${indexOnly}]`}`);
  }
  console.log(`attributes: ${matched}/${keys.length} entities match the chain's attribute names, types and values`);
}

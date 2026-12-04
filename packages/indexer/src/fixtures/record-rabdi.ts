// Records a short real Rabdi window for tests: `pnpm --filter @arkiv-agent/indexer fixtures:record-rabdi
// <fromBlock> <toBlock> <owner,…> [maxTxsPerOwner]`. Rabdi's eth_getLogs fails outside a short hot window
// (`segment_range_of … NotImplemented`), so this walks blocks and reads each kept transaction's receipt.
// Keep `owners` to load generators and test writers so no third-party records land in the repo.
// A plain viem client on the public endpoint: no access key, no network layer (that is packages/core).
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS } from "@arkiv-agent/core";
import { createPublicClient, type Hex, http, parseEventLogs } from "viem";
import { stringify } from "./format.ts";

const RPC = "https://rpc.rabdi.db-chain.testnet.arkiv.network";
const [from, to, ownerList, cap] = process.argv.slice(2);
if (!from || !to || !ownerList) throw new Error("usage: record-rabdi <fromBlock> <toBlock> <owner,…> [maxTxsPerOwner]");
const maxPerOwner = cap ? Number(cap) : Number.POSITIVE_INFINITY;
const kept = new Map<Hex, number>();
const [fromBlock, toBlock] = [BigInt(from), BigInt(to)];
const owners = ownerList.toLowerCase().split(",") as Hex[];
const client = createPublicClient({ transport: http(RPC, { retryCount: 2 }) });

const inputs: Record<Hex, Hex> = {};
const logs = [];
for (let b = fromBlock; b <= toBlock; b++) {
  const block = await client.getBlock({ blockNumber: b, includeTransactions: true });
  for (const tx of block.transactions) {
    const from = tx.from.toLowerCase() as Hex;
    if (tx.to?.toLowerCase() !== ARKIV_ADDRESS.toLowerCase() || !owners.includes(from) || (kept.get(from) ?? 0) >= maxPerOwner) continue;
    const receipt = await client.getTransactionReceipt({ hash: tx.hash });
    if (receipt.status !== "success") continue;
    inputs[tx.hash] = tx.input;
    kept.set(from, (kept.get(from) ?? 0) + 1);
    for (const { blockNumber, logIndex, transactionHash, eventName, args } of parseEventLogs({ abi: ENTITY_EVENTS_ABI, logs: receipt.logs, strict: true })) {
      logs.push({ blockNumber, logIndex, transactionHash, eventName, args });
    }
  }
}

const out = join(import.meta.dirname, "../../test/fixtures/rabdi-window.json");
await writeFile(out, stringify({ chainId: await client.getChainId(), fromBlock, toBlock, owners, logs: logs as never, inputs }));
console.log(`recorded ${logs.length} logs, ${Object.keys(inputs).length} txs (blocks ${fromBlock}..${toBlock}) -> ${out}`);

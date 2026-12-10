// Records a short real window for tests from an SDK 0.8 network (`--network tiramisu`, the default, or
// `--network sorbet`; `--blocks N`, default 40). Keeps only transactions from the window's two busiest
// writers (Arkiv's load generators: random data), so no third-party records land in the repo.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS, createSdk08Client, parseNetwork } from "@arkiv-agent/core";
import type { Hex } from "viem";
import { stringify } from "./format.ts";

const arg = (name: string) => { const i = process.argv.indexOf(name); return i === -1 ? undefined : process.argv[i + 1]; };
const network = parseNetwork(arg("--network") ?? "tiramisu");
if (!network) throw new Error("--network must name an SDK 0.8 network (tiramisu, sorbet)");
// Sorbet writes ~66 creates per 1,000 blocks (spike), so it needs a longer window than Tiramisu.
const BLOCKS = BigInt(arg("--blocks") ?? 40);
const client = createSdk08Client(network);
const toBlock = (await client.getBlockNumber()) - 10n;
const fromBlock = toBlock - BLOCKS + 1n;
const logs = await client.getLogs({ address: ARKIV_ADDRESS, events: ENTITY_EVENTS_ABI, fromBlock, toBlock, strict: true });

const creates = new Map<Hex, number>();
for (const l of logs) if (l.eventName === "EntityCreated") creates.set(l.args.owner, (creates.get(l.args.owner) ?? 0) + 1);
const owners = [...creates].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([o]) => o);

const byTx = Map.groupBy(logs, (l) => l.transactionHash);
const kept = [...byTx].filter(([, ls]) => ls.every((l) => "owner" in l.args && owners.includes(l.args.owner as Hex)));
const inputs: Record<Hex, Hex> = {};
for (const [tx] of kept) inputs[tx] = (await client.getTransaction({ hash: tx })).input;

const out = join(import.meta.dirname, `../../test/fixtures/${network}-window.json`);
const keptLogs = kept.flatMap(([, ls]) => ls).map(({ blockNumber, logIndex, transactionHash, eventName, args }) => ({ blockNumber, logIndex, transactionHash, eventName, args }));
await writeFile(out, stringify({ chainId: await client.getChainId(), fromBlock, toBlock, owners, logs: keptLogs as never, inputs }));
console.log(`recorded ${keptLogs.length} logs, ${kept.length} txs from ${owners.join(", ")} (blocks ${fromBlock}..${toBlock}) -> ${out}`);

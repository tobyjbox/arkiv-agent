// Rabdi receipt skip: walk a block range with and without the bloom skip, at the same lane budgets
// and span/lookahead as the indexer, and check both give identical events and inputs.
// Usage: tsx --env-file=<.env> scripts/bench/rabdi-receipt-skip.ts <from> <blocks> [--out <file.jsonl>]
// Budgets: ARKIV_RABDI_KEYED_RPS / ARKIV_RABDI_PUBLIC_RPS (as the indexer); keyed lane only with a key.
import { appendFileSync } from "node:fs";
import { createArkivClient, NETWORKS, type RabdiClient } from "../../packages/core/src/index.ts";
import { createLanes, type LaneSpec } from "../../packages/indexer/src/lanes.ts";
import { RABDI_LOOKAHEAD, RABDI_SPAN } from "../../packages/indexer/src/reader.ts";
import { type BlockReader, WALK_BATCH, walkEvents } from "../../packages/indexer/src/walk.ts";

const [from, blocks] = process.argv.slice(2, 4).map((a) => BigInt(a!));
const outAt = process.argv.indexOf("--out");
const out = outAt > 0 ? process.argv[outAt + 1] : undefined;
const rps = (name: string, fallback: number) => Number(process.env[name]) || fallback;

const calls = { getBlock: 0, getTransactionReceipt: 0 };
const counted = (client: RabdiClient): BlockReader => ({
  getBlock: (args) => { calls.getBlock++; return (client as unknown as BlockReader).getBlock(args); },
  getTransactionReceipt: (args) => { calls.getTransactionReceipt++; return (client as unknown as BlockReader).getTransactionReceipt(args); },
});
const hasKey = Boolean(process.env[NETWORKS.rabdi.env.key]?.trim());
const specs: LaneSpec<BlockReader>[] = [
  ...(hasKey ? [{ name: "keyed", client: counted(createArkivClient("rabdi", { batch: WALK_BATCH })), perSecond: rps("ARKIV_RABDI_KEYED_RPS", 400) }] : []),
  { name: "public", client: counted(createArkivClient("rabdi", { batch: WALK_BATCH, env: { ...process.env, [NETWORKS.rabdi.env.key]: undefined } })), perSecond: rps("ARKIV_RABDI_PUBLIC_RPS", 150) },
];
const budget = specs.reduce((sum, s) => sum + s.perSecond, 0);

const spans: [bigint, bigint][] = [];
for (let s = from!; s < from! + blocks!; s += RABDI_SPAN) spans.push([s, [s + RABDI_SPAN - 1n, from! + blocks! - 1n].reduce((a, b) => (a < b ? a : b))]);

/** Walks every span, RABDI_LOOKAHEAD in flight, as the indexer's sync does; returns the spans' results in order. */
async function walk(bloomSkip: boolean) {
  const lanes = createLanes(specs);
  calls.getBlock = calls.getTransactionReceipt = 0;
  const results: Awaited<ReturnType<typeof walkEvents>>[] = [];
  let next = 0;
  const t0 = performance.now();
  await Promise.all(Array.from({ length: RABDI_LOOKAHEAD }, async () => {
    while (next < spans.length) {
      const i = next++;
      results[i] = await walkEvents(lanes, spans[i]![0], spans[i]![1], { bloomSkip });
    }
  }));
  const seconds = (performance.now() - t0) / 1000;
  const total = calls.getBlock + calls.getTransactionReceipt;
  const line = {
    at: new Date().toISOString(), from: String(from), to: String(from! + blocks! - 1n), blocks: Number(blocks), bloomSkip, budgetPerSecond: budget,
    lanes: specs.map((s) => s.name), ...calls, calls: total, callsPer10kBlocks: Math.round((total * 10_000) / Number(blocks)),
    seconds: +seconds.toFixed(1), blocksPerSecond: +(Number(blocks) / seconds).toFixed(1), events: results.reduce((n, r) => n + r.events.length, 0),
  };
  console.log(JSON.stringify(line));
  if (out) appendFileSync(out, `${JSON.stringify(line)}\n`);
  return results;
}

const json = (v: unknown) => JSON.stringify(v, (_, x) => (typeof x === "bigint" ? String(x) : x instanceof Map ? [...x] : x));
const full = await walk(false);
const skipped = await walk(true);
// Span by span: one string of a dense range's events is past V8's string limit.
const differing = spans.map((_, i) => i).filter((i) => json(full[i]) !== json(skipped[i]));
const identical = differing.length === 0;
const verdict = { from: String(from), blocks: Number(blocks), identical, spans: spans.length, differingSpans: differing.length };
console.log(JSON.stringify(verdict));
if (out) appendFileSync(out, `${JSON.stringify(verdict)}\n`);
process.exit(identical ? 0 : 1);

// `pnpm index` syncs once and exits; `pnpm index --watch` keeps following the chain head.
// Both are safe to stop at any point (Ctrl-C) and resume. `--network rabdi|tiramisu|sorbet|both` picks the
// index (default: ARKIV_NETWORK, else Rabdi); each network has its own database file.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { NETWORKS } from "@arkiv-agent/core";
import { countLive, createIndexStore, databasePath, openSqlite, repoRoot, setDefaultNetwork } from "@arkiv-agent/db";
import { storeAggregates } from "./aggregates.ts";
import { runBoth } from "./both.ts";
import { createCalldataCache } from "./calldata-cache.ts";
import { createDecodeMetrics, decodeProgress } from "./decode-metrics.ts";
import { createEnricher } from "./enrich.ts";
import { acquireIndexerLock, migrate } from "./lock.ts";
import { cliNetwork, indexerSetup, safeMessage } from "./setup.ts";
import { feedFloor, openChain, syncEvents } from "./sync.ts";
import { createTelemetryLog } from "./telemetry-log.ts";

const chosen = cliNetwork(process.argv, true);
if (chosen === "both") process.exit(await runBoth(process.argv.slice(2)));
const network = chosen;
setDefaultNetwork(network);
const isWatch = process.argv.includes("--watch");
const TICK_MS = 2_000;
const MAX_BACKOFF_MS = 30_000;
const STATUS_MS = 30_000;
/** Recent history that gets attributes (activity charts): 7 days of 2 s blocks. */
const HISTORY_BLOCKS = 7n * 43_200n;
/** Insights and Financials results are recomputed this often in --watch (the pages move by the day). */
const AGGREGATES_MS = 30_000;

mkdirSync(dirname(databasePath(network)), { recursive: true });
const telemetry = createTelemetryLog(network, join(repoRoot(), "data", "logs"));
let isStopping = false;
acquireIndexerLock(databasePath(network), () => {
  if (isStopping) return;
  isStopping = true;
  // Give queued appends a chance to finish and preserve the lock's exit cleanup.
  const deadline = setTimeout(() => process.exit(130), 1_000);
  void telemetry.close().then(() => { clearTimeout(deadline); process.exit(130); });
});
migrate(network);
const { reader, input, current, format, rate } = indexerSetup(network);
const db = openSqlite(databasePath(network));
const store = createIndexStore(db);
const calldata = NETWORKS[network].history === "walk" ? createCalldataCache() : null;
telemetry.record({ event: "start", mode: isWatch ? "watch" : "once", indexedBlock: String(store.readState()?.indexedBlock ?? 0n) });
const startState = await openChain(reader, store);
const metrics = createDecodeMetrics();
const enricher = createEnricher(db, input, {
  ...(current && { current }), ...(calldata && { cachedInput: calldata.get }), format, metrics,
});
console.log(`index ${reader.network.name} ${databasePath(network)} at block ${startState.indexedBlock}, reading at ${rate}`);

const secondsSince = (t: number) => ((performance.now() - t) / 1000).toFixed(0);

async function syncTick(isQuiet: boolean) {
  const started = performance.now();
  let lastLog = 0;
  const r = await syncEvents(reader, store, store.readState() ?? startState, {
    ...(calldata && { rememberInputs: calldata.remember }),
    onProgress: ({ to, target, events }) => {
      if (isQuiet || performance.now() - lastLog < 2_000) return;
      lastLog = performance.now();
      console.log(`  block ${to} / ${target} · ${events} events · ${secondsSince(started)}s`);
    },
  });
  if (r.to >= r.from && !isQuiet) console.log(`synced ${r.from}..${r.to}: ${r.events} events in ${secondsSince(started)}s`);
  return r;
}

/** Decodes attributes in batches; returns how many entities it handled. */
async function enrich(maxBatches: number, batchSize: number, signal?: AbortSignal): Promise<number> {
  const indexed = store.readState()?.indexedBlock ?? 0n;
  const since = indexed > HISTORY_BLOCKS ? indexed - HISTORY_BLOCKS : 0n;
  const total = maxBatches > 1 ? enricher.pendingCount(since) : batchSize;
  if (total === 0) return 0;
  const started = performance.now();
  let done = 0;
  for (let i = 0; i < maxBatches; i++) {
    const r = await enricher.run(since, batchSize, feedFloor(indexed), signal);
    done += r.written + r.failed;
    if (r.written + r.failed === 0) break;
    if (maxBatches > 1) {
      const rate = done / Math.max(1, (performance.now() - started) / 1000);
      console.log(`  attributes ${done} / ${total} · ${r.failed} undecodable · ~${Math.ceil((total - done) / rate / 60)} min left`);
    }
  }
  return done;
}

function status() {
  const at = new Date();
  const state = store.readState();
  const indexed = state?.indexedBlock ?? 0n;
  const snapshot = {
    chainHead: String(state?.chainHead ?? 0n),
    indexedBlock: String(indexed),
    liveRecords: countLive(db),
    queuedRecords: enricher.pendingCount(indexed > HISTORY_BLOCKS ? indexed - HISTORY_BLOCKS : 0n),
    decode: metrics.takeWindow(),
  };
  console.log(`${at.toISOString()} head ${snapshot.chainHead} · indexed ${snapshot.indexedBlock} · ${snapshot.liveRecords} live · ${snapshot.queuedRecords} to decode`);
  console.log(decodeProgress(snapshot.decode));
  telemetry.record({ event: "status", ...snapshot }, at);
}

if (!isWatch) {
  const statusTimer = setInterval(status, STATUS_MS).unref();
  // Decoding can take a while on the public RPC; a second pass catches up the blocks it took.
  for (const isQuiet of [false, true]) {
    await syncTick(isQuiet);
    await enrich(Number.POSITIVE_INFINITY, 200);
  }
  clearInterval(statusTimer);
  status();
  console.log(`stored the Insights and Financials results in ${storeAggregates(db).seconds}s`);
  await telemetry.close();
  console.log("done");
} else {
  // Two loops: sync keeps the feed within a tick of the head; decoding drains its queue alongside.
  const loop = async (name: string, step: () => Promise<boolean>) => {
    let backoff = TICK_MS;
    for (;;) {
      try {
        const isBusy = await step();
        backoff = TICK_MS;
        if (isBusy) continue;
      } catch (error) {
        backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
        console.error(`${name} failed, retrying in ${backoff / 1000}s:`, safeMessage(error)); // keys redacted (T07 I1)
        telemetry.record({ event: "retry", step: name, backoffMs: backoff, error });
      }
      await new Promise((r) => setTimeout(r, backoff));
    }
  };
  status();
  setInterval(status, STATUS_MS);
  /** A decode batch should take seconds; past this it is treated as hung, logged and retried. */
  const BATCH_LIMIT_MS = 60_000;
  const decodeStep = async () => {
    const controller = new AbortController();
    let timer: NodeJS.Timeout | undefined;
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error(`decode batch took over ${BATCH_LIMIT_MS / 1000}s`);
        controller.abort(error);
        reject(error);
      }, BATCH_LIMIT_MS);
    });
    try {
      const n = await Promise.race([enrich(1, 50, controller.signal), limit]);
      return n > 0;
    } finally {
      clearTimeout(timer);
    }
  };
  let isFirstStore = true;
  const aggregateStep = async () => {
    const r = storeAggregates(db);
    if (isFirstStore) console.log(`stored the Insights and Financials results in ${r.seconds}s; recomputed every ${AGGREGATES_MS / 1000}s`);
    isFirstStore = false;
    await new Promise((resolve) => setTimeout(resolve, AGGREGATES_MS));
    return true;
  };
  await Promise.all([
    loop("sync", async () => (await syncTick(true), false)),
    loop("decode", decodeStep),
    loop("aggregates", aggregateStep),
  ]);
}

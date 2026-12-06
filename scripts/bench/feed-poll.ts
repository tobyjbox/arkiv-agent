// Measurement harness for T10 (A42): change-feed read cost under concurrent polls and a growing decode
// queue, and its effect on the indexer's write loop. Not product code. Runs ONLY on a copied index:
//   sqlite3 -readonly data/arkiv-agent-rabdi.db ".backup '/tmp/bench/rabdi.db'"
//   pnpm exec tsx scripts/bench/feed-poll.ts /tmp/bench/rabdi.db > feed-poll.json
// It rewrites `decodedBlock` on the copy to set the queue size, and restores the original values at the end.
import { fork } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createDecodeStore } from "../../packages/db/src/decode-store.ts";
import { DECODE_GRACE_BLOCKS } from "../../packages/db/src/entities.ts";
import { readFeed } from "../../packages/db/src/feed.ts";
import { createPrisma } from "../../packages/db/src/prisma.ts";
import { openSqlite } from "../../packages/db/src/sqlite.ts";

const [path, role] = process.argv.slice(2);
if (!path) throw new Error("usage: feed-poll.ts <copied index .db>");
const live = realpathSync(path);
if (/\/data\/arkiv-agent(-rabdi)?\.db$/.test(live) && !process.env.BENCH_ALLOW_DATA_DIR) {
  throw new Error(`Refusing to run on ${live}: copy the index first (set BENCH_ALLOW_DATA_DIR=1 for a worktree copy)`);
}

const pct = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]! : NaN; };
const stats = (xs: number[]) => ({ n: xs.length, p50: +pct(xs, 50).toFixed(2), p95: +pct(xs, 95).toFixed(2), max: +Math.max(...xs).toFixed(2) });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ms = (t0: bigint) => Number(process.hrtime.bigint() - t0) / 1e6;

// ---- writer child: the decoder's write transaction (decode-store.ts `write`) at a fixed rate ----
if (role === "writer") {
  const db = openSqlite(live);
  const store = createDecodeStore(db, 1_000_000);
  // Re-write already decoded records with their own attributes: the same work, no change in state.
  const keys = db.prepare(`SELECT key, decodedBlock, contentType, schemaSig, payloadBytes, payloadPreview FROM "Entity"
    WHERE status = 'live' AND decodedBlock > 0 ORDER BY createdAtBlock DESC LIMIT 2000`).safeIntegers().all() as {
      key: string; decodedBlock: bigint; contentType: string | null; schemaSig: string; payloadBytes: bigint | null; payloadPreview: string | null }[];
  const attrs = db.prepare(`SELECT name, type, value, indexed FROM "Attribute" WHERE entityKey = ?`);
  const work = keys.map((k) => ({ k, a: (attrs.all(k.key) as { name: string; type: string; value: string; indexed: number }[])
    .map((r) => [r.name, { type: r.type, value: r.value, indexed: r.indexed === 1 }] as [string, { type: string; value: string; indexed: boolean }]) }));
  process.on("message", async (m: { rate: number; seconds: number }) => {
    const lat: number[] = []; const cpu0 = process.cpuUsage(); const t0 = Date.now(); let i = 0;
    while (Date.now() - t0 < m.seconds * 1000) {
      const w = work[i++ % work.length]!;
      const s = process.hrtime.bigint();
      store.write(w.k.key, { attrs: w.a, contentType: w.k.contentType, schemaSig: w.k.schemaSig, payloadBytes: w.k.payloadBytes === null ? null : Number(w.k.payloadBytes), payloadPreview: w.k.payloadPreview }, w.k.decodedBlock, 0n);
      lat.push(ms(s));
      await sleep(Math.max(0, i * (1000 / m.rate) - (Date.now() - t0)));
    }
    const c = process.cpuUsage(cpu0);
    process.send!({ ...stats(lat), cpuPct: +(((c.user + c.system) / 1000) / (m.seconds * 10)).toFixed(1) });
  });
  process.send!("ready");
} else {
  await main();
}

async function main() {
  const db = openSqlite(live);
  const indexed = (db.prepare(`SELECT indexedBlock FROM "SyncState" WHERE id = 1`).get() as { indexedBlock: number }).indexedBlock;
  db.exec(`CREATE TABLE IF NOT EXISTS bench_orig AS SELECT key, decodedBlock FROM "Entity" WHERE status = 'live' AND decodedBlock IS NULL`);
  const busy = (db.prepare(`SELECT owner FROM "Entity" WHERE createdAtBlock >= ? GROUP BY owner HAVING COUNT(*) > 5000`).pluck().all(indexed - 302_400) as string[]);
  const busyJson = JSON.stringify(busy);

  // Queue of exactly `n` records the feed counts: everything decoded, then `n` non-load-generator live records undecoded again.
  const setQueue = db.transaction((n: number) => {
    db.prepare(`UPDATE "Entity" SET decodedBlock = createdAtBlock WHERE status = 'live' AND decodedBlock IS NULL`).run();
    db.prepare(`UPDATE "Entity" SET decodedBlock = NULL WHERE key IN (SELECT key FROM "Entity" WHERE status = 'live'
      AND createdAtBlock <= ? AND decodedBlock > 0 AND owner NOT IN (SELECT value FROM json_each(?)) ORDER BY key LIMIT ?)`).run(indexed - DECODE_GRACE_BLOCKS - 1, busyJson, n);
  });
  const restore = () => db.transaction(() => {
    db.prepare(`UPDATE "Entity" SET decodedBlock = createdAtBlock WHERE status = 'live' AND decodedBlock IS NULL`).run();
    db.prepare(`UPDATE "Entity" SET decodedBlock = NULL WHERE key IN (SELECT key FROM bench_orig)`).run();
  })();

  const writer = fork(fileURLToPath(import.meta.url), [live, "writer"], { execArgv: process.execArgv });
  await new Promise((r) => writer.once("message", r));
  const writeFor = (rate: number, seconds: number) => new Promise<Record<string, number>>((r) => { writer.once("message", r as never); writer.send({ rate, seconds }); });

  const prisma = createPrisma(`file:${live}`);
  // One app process serves every client (Next.js with one Prisma client per network), so clients share it.
  async function poll(clients: number, seconds: number, intervalMs: number) {
    const lat: number[] = []; const cursors: (number | null)[] = Array(clients).fill(null);
    const cpu0 = process.cpuUsage(); const t0 = Date.now();
    await Promise.all(cursors.map(async (_, c) => {
      if (intervalMs) await sleep(Math.random() * intervalMs);
      while (Date.now() - t0 < seconds * 1000) {
        const s = process.hrtime.bigint();
        const f = await readFeed(prisma, cursors[c]!);
        lat.push(ms(s)); cursors[c] = Number(f.cursor);
        if (intervalMs) await sleep(intervalMs); else await new Promise((r) => setImmediate(r));
      }
    }));
    const c = process.cpuUsage(cpu0); const wall = (Date.now() - t0) / 1000;
    return { ...stats(lat), pollsPerSec: +(lat.length / wall).toFixed(1), cpuPct: +(((c.user + c.system) / 1000) / (wall * 10)).toFixed(1) };
  }

  const results: Record<string, unknown>[] = [];
  const out = (r: Record<string, unknown>) => { results.push(r); console.error(JSON.stringify(r)); };
  try {
    out({ phase: "writer-alone", ...(await writeFor(50, 20)) });
    for (const queue of [0, 1_000, 10_000, 50_000]) {
      setQueue(queue);
      const cold = process.hrtime.bigint(); const first = await readFeed(createPrisma(`file:${live}`), null);
      out({ phase: "cold-first-read", queue, undecodedLive: first.undecodedLive, ms: +ms(cold).toFixed(1) });
      await readFeed(prisma, null); // warm the shared client's load-generator cache
      for (const clients of [1, 5, 20]) out({ phase: "closed-loop", queue, clients, ...(await poll(clients, 10, 0)) });
      const [paced, write] = await Promise.all([poll(20, 30, 5_000), writeFor(50, 30)]);
      out({ phase: "paced-20-clients+writer", queue, read: paced, write });
      const [stress, write2] = await Promise.all([poll(20, 20, 0), writeFor(50, 20)]);
      out({ phase: "closed-20-clients+writer", queue, read: stress, write: write2 });
    }
  } finally {
    restore(); writer.kill(); await prisma.$disconnect(); db.close();
  }
  console.log(JSON.stringify({ indexedBlock: indexed, busyOwners: busy.length, results }, null, 1));
}

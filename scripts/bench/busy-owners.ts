// T10: what the change feed's load-generator lookup costs (feed.ts busyOwners, refreshed every 60 s).
// Usage: tsx scripts/bench/busy-owners.ts <copied index .db>
import { createPrisma } from "../../packages/db/src/prisma.ts";
import { readFeed } from "../../packages/db/src/feed.ts";
const path = process.argv[2]!;
const times: number[] = [];
for (let i = 0; i < 5; i++) {
  const prisma = createPrisma(`file:${path}`); // a new client has an empty cache, so the lookup runs
  const t0 = performance.now(); await readFeed(prisma, null); const cold = performance.now() - t0;
  const t1 = performance.now(); await readFeed(prisma, null); const warm = performance.now() - t1;
  times.push(cold - warm); await prisma.$disconnect();
}
// Under load: 19 clients polling back to back while one fresh client does its lookup.
const shared = createPrisma(`file:${path}`); await readFeed(shared, null);
let stop = false; const loops = Array.from({ length: 19 }, async () => { while (!stop) { await readFeed(shared, null); await new Promise((r) => setImmediate(r)); } });
await new Promise((r) => setTimeout(r, 1000));
const fresh = createPrisma(`file:${path}`);
const t2 = performance.now(); await readFeed(fresh, null); const underLoad = performance.now() - t2;
stop = true; await Promise.all(loops);
console.log(JSON.stringify({ lookupMsAlone: times.map((t) => +t.toFixed(0)), firstReadUnder19ClientsMs: +underLoad.toFixed(0) }));

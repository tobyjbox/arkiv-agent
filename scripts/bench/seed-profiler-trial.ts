// T05 (sorbet-support): seed profiler trial on Sorbet's public endpoint.
//   rate:    N readers, each on its own partition, P pages each, at one pinned block -> pages/s
//   profile: one partition end to end (capped), profile + facet rows into a scratch SQLite file,
//            then resolve sampled reference targets and key-shaped candidates with arkiv_getEntity
// Usage (from packages/indexer): pnpm exec tsx ../../scripts/bench/seed-profiler-trial.ts rate <readers> <pages> [out.jsonl]
//                                pnpm exec tsx ../../scripts/bench/seed-profiler-trial.ts profile "<kind>" <maxPages> <scratch.db> [out.jsonl]
import { appendFileSync, statSync } from "node:fs";
import { createArkivClient } from "../../packages/core/src/index.ts";
import { openSqlite } from "../../packages/db/src/sqlite.ts";
import { createFacetWriter } from "../../packages/indexer/src/seed/facets.ts";
import { createProfiler } from "../../packages/indexer/src/seed/profile.ts";
import { readPartition } from "../../packages/indexer/src/seed/read.ts";

const SEEDED = "$createdAt = u64(0)";
const PARTITIONS = ["kind = str('compilation')", "kind = str('sourcefile')", "kind = str('code')", "kind = str('blob')",
  "kind = str('verified_contract') AND chainid = u64(1)", "kind = str('verified_contract') AND chainid = u64(10)",
  "kind = str('verified_contract') AND chainid = u64(137)", "kind = str('verified_contract') AND chainid = u64(8453)"].map((p) => `${SEEDED} AND ${p}`);
const client = createArkivClient("sorbet", { retryCount: 2 });
const [mode, ...args] = process.argv.slice(2);
const emit = (out: string | undefined, line: object) => { console.log(JSON.stringify(line)); if (out) appendFileSync(out, `${JSON.stringify(line)}\n`); };
const block = (await client.getBlockNumber()) - 10n;

if (mode === "rate") {
  const [readers, pages, out] = [Number(args[0]), Number(args[1]), args[2]];
  const t0 = performance.now();
  const per = await Promise.all(PARTITIONS.slice(0, readers).map(async (query) => {
    const ms: number[] = [];
    let rows = 0;
    for await (const page of readPartition(client, "sorbet", query, block, { maxPages: pages })) { ms.push(page.ms); rows += page.records.length; }
    return { query: query.slice(SEEDED.length + 5), pages: ms.length, rows, medianMs: Math.round([...ms].sort((a, b) => a - b)[Math.floor(ms.length / 2)] ?? 0) };
  }));
  const seconds = (performance.now() - t0) / 1000;
  const total = per.reduce((n, p) => n + p.pages, 0);
  emit(out, { at: new Date().toISOString(), mode, readers, block: String(block), pages: total, rows: per.reduce((n, p) => n + p.rows, 0), seconds: +seconds.toFixed(1), pagesPerSecond: +(total / seconds).toFixed(2), per });
} else if (mode === "profile") {
  const [kind, maxPages, dbPath, out] = [args[0]!, Number(args[1]), args[2]!, args[3]];
  const query = `${SEEDED} AND kind = str('${kind}')`;
  const profiler = createProfiler();
  const db = openSqlite(dbPath);
  const facets = createFacetWriter(db);
  const t0 = performance.now();
  let pages = 0, rows = 0, complete = true;
  for await (const page of readPartition(client, "sorbet", query, block, { maxPages, payload: true })) {
    pages++; rows += page.records.length;
    for (const r of page.records) profiler.add(r);
    facets.write(page.records);
    if (pages === maxPages && page.records.length === 200) complete = false;
  }
  const seconds = (performance.now() - t0) / 1000;
  const profile = profiler.result();
  // Resolve sampled reference targets and candidate hashes to the kind they point at (null: not a record).
  const kindOf = async (key: string) => {
    const e = (await client.request({ method: "arkiv_getEntity" as never, params: [key] as never }).catch(() => null)) as { attributes?: { name: string; value: unknown }[] } | null;
    return e ? String(e.attributes?.find((a) => a.name === "kind")?.value ?? "(no kind)") : null;
  };
  const resolved: Record<string, Record<string, number>> = {};
  for (const d of profile) {
    for (const [attr, r] of [...Object.entries(d.refs).map(([a, r]) => [a, r.targets] as const), ...Object.entries(d.refCandidates)]) {
      const tally: Record<string, number> = {};
      for (const t of r.slice(0, 50)) { const k = (await kindOf(t)) ?? "(not a record)"; tally[k] = (tally[k] ?? 0) + 1; }
      resolved[attr] = tally;
    }
  }
  db.exec("VACUUM");
  db.close();
  const profileBytes = JSON.stringify(profile).length;
  emit(out, { at: new Date().toISOString(), mode, kind, block: String(block), pages, rows, complete, seconds: +seconds.toFixed(1), pagesPerSecond: +(pages / seconds).toFixed(2),
    datasets: profile.length, profileBytes, facetDbBytes: statSync(dbPath).size, facetBytesPerRow: Math.round(statSync(dbPath).size / Math.max(rows, 1)), resolved,
    fields: Object.fromEntries(profile.flatMap((d) => Object.entries(d.fields).map(([n, f]) => [n, `${f.distinct.exact ? "" : ">="}${f.distinct.value} distinct, top ${f.top.exact ? "exact" : `sampled (${f.top.sample})`}`]))) });
} else {
  throw new Error("usage: rate <readers> <pages> [out] | profile <kind> <maxPages> <scratch.db> [out]");
}

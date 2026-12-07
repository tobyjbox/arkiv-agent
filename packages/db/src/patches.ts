import { dayOf } from "./entities.ts";
import { readDb } from "./read.ts";
import type { Sqlite } from "./sqlite.ts";

/** Updates (patches) per UTC day and the record owner's wallet (lowercased); see dailyCreates. */
export function dailyUpdates(blockZeroMs: number, db: Sqlite = readDb()): { day: number; wallet: string; writes: number }[] {
  return db.prepare(`SELECT ${dayOf("p.block")} AS day, lower(e.owner) AS wallet, COUNT(*) AS writes FROM "Patch" p JOIN "Entity" e ON e.key = p.entityKey GROUP BY day, wallet`).all(blockZeroMs) as
    { day: number; wallet: string; writes: number }[];
}

/** Updates per record owner's wallet (lowercased) since `sinceBlock`. */
export function updatesByWallet(sinceBlock: number, db: Sqlite = readDb()): { w: string; n: number }[] {
  return db.prepare(`SELECT lower(e.owner) AS w, COUNT(*) AS n FROM "Patch" p JOIN "Entity" e ON e.key = p.entityKey WHERE p.block >= ? GROUP BY w`).all(sinceBlock) as { w: string; n: number }[];
}

/** One scan of the patch history for all spend windows, with the same owner attribution per window. */
export function updatesByWalletInWindows(sinceBlocks: readonly number[], db: Sqlite = readDb()): { w: string; n: number }[][] {
  if (sinceBlocks.length === 0) return [];
  const counts = sinceBlocks.map((_, i) => `COUNT(*) FILTER (WHERE p.block >= ?) AS writes${i}`);
  const rows = db.prepare(`
    SELECT lower(e.owner) AS w, ${counts.join(", ")}
    FROM "Patch" p JOIN "Entity" e ON e.key = p.entityKey
    WHERE p.block >= ? GROUP BY w ORDER BY w
  `).all(...sinceBlocks, Math.min(...sinceBlocks)) as ({ w: string } & Partial<Record<`writes${number}`, number>>)[];
  return sinceBlocks.map((_, i) => rows.flatMap((row) => {
    const n = row[`writes${i}`];
    return n ? [{ w: row.w, n }] : [];
  }));
}

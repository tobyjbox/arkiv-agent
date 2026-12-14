import { readDb } from "./read.ts";
import type { Sqlite } from "./sqlite.ts";

/** One tagged schema a creator wrote before the catalogue's window: its field names and how many records carried each. */
export type SchemaHistoryRow = { creator: string; schema: string; field: string; records: number };

/**
 * Classification history (classification-enhance S2): the `arkiv.schema` tags and field names of decoded
 * records that are no longer live and were created before `beforeBlock`, so the catalogue no longer holds
 * them. Names only, never values. About 1.2 s on Rabdi; callers cache it (decode `historySummary`).
 */
export function schemaHistory(beforeBlock: number, db: Sqlite = readDb()): SchemaHistoryRow[] {
  return db.prepare(`
    SELECT lower(e.creator) AS creator, s.value AS schema, a.name AS field, COUNT(*) AS records
    FROM "Entity" e
    JOIN "Attribute" s ON s."entityKey" = e.key AND s.name = 'arkiv.schema' AND s.type = 'str'
    JOIN "Attribute" a ON a."entityKey" = e.key
    WHERE e.status != 'live' AND e."decodedBlock" > 0 AND e."createdAtBlock" < ?
    GROUP BY 1, 2, 3
    ORDER BY 1, 2, 3`).all(Math.floor(beforeBlock)) as SchemaHistoryRow[];
}

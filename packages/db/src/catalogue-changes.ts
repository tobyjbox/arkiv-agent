// Catalogue incremental refresh (T08, A42; on unless CATALOGUE_INCREMENTAL=0): the catalogue's entity rows with
// a stamp that changes whenever anything a catalogue record is built from changes, and attributes by key.
import { catalogueScope, type EntityRow } from "./entities.ts";
import type { AttributeRow } from "./attributes.ts";
import { readDb } from "./read.ts";
import type { Sqlite } from "./sqlite.ts";

/** An entity row and its stamp: the row's columns plus the decode block and schema, which every attribute write moves. */
export type StampedEntityRow = EntityRow & { stamp: string };

/** `catalogueEntities` with a stamp per row. Attributes are written only by a decode, and each decode moves `decodedBlock`. */
export function catalogueEntitiesStamped(sinceBlock: number, db: Sqlite = readDb()): StampedEntityRow[] {
  return db.prepare(`SELECT key, owner, NULLIF(creator, owner) AS creator, status, createdAtBlock, updatedAtBlock, expiresAt, contentType, payloadBytes,
      owner || '|' || status || '|' || updatedAtBlock || '|' || expiresAt || '|' || IFNULL(contentType, '') || '|' || IFNULL(payloadBytes, '') || '|' || decodedBlock || '|' || IFNULL(schemaSig, '') AS stamp
    FROM "Entity" e WHERE ${catalogueScope(sinceBlock)}`).safeIntegers().all() as StampedEntityRow[];
}

const chunks = <T,>(xs: readonly T[], n = 500): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/** These entities' attributes (same columns as `catalogueAttributes`). */
export function catalogueAttributesByKeys(keys: readonly string[], db: Sqlite = readDb()): AttributeRow[] {
  return chunks(keys).flatMap((ks) => db.prepare(`SELECT entityKey, name, type, value, indexed FROM "Attribute" WHERE entityKey IN (${ks.map(() => "?").join(",")})`)
    .raw(true).all(...ks) as AttributeRow[]);
}

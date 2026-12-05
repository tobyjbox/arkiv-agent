import { catalogueScope } from "./entities.ts";
import { readDb } from "./read.ts";
import type { Sqlite } from "./sqlite.ts";

/** One stored attribute: entity key, name, type tag, canonical text value, indexed (1, or 0 for a Rabdi attribute the node does not index). */
export type AttributeRow = [key: string, name: string, type: string, value: string, indexed: 0 | 1];

/** Attributes of the entities in the catalogue's scope, streamed. */
export function catalogueAttributes(sinceBlock: number, db: Sqlite = readDb()): Iterable<AttributeRow> {
  return db.prepare(`SELECT a.entityKey, a.name, a.type, a.value, a.indexed FROM "Attribute" a JOIN "Entity" e ON e.key = a.entityKey WHERE ${catalogueScope(sinceBlock)}`)
    .raw(true).iterate() as Iterable<AttributeRow>;
}

/** Text attributes among `fields` whose value equals `text`, ignoring case (at most 5,000). */
export function findTextValues(fields: readonly string[], text: string, db: Sqlite = readDb()): { entityKey: string; name: string; value: string }[] {
  return db.prepare(`SELECT entityKey, name, value FROM "Attribute" WHERE name IN (${fields.map(() => "?").join(",")}) AND type = 'str' AND value = ? COLLATE NOCASE LIMIT 5000`)
    .all(...fields, text) as { entityKey: string; name: string; value: string }[];
}

/** An entity's attributes, by name. */
export function entityAttributes(key: string, db: Sqlite = readDb()): { name: string; type: string; value: string; indexed: boolean }[] {
  return (db.prepare(`SELECT name, type, value, indexed FROM "Attribute" WHERE entityKey = ? ORDER BY name`).all(key) as { name: string; type: string; value: string; indexed: 0 | 1 }[])
    .map((a) => ({ ...a, indexed: a.indexed === 1 }));
}

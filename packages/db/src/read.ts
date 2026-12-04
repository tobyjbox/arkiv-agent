import type { NetworkId } from "@arkiv-agent/core";
import Database from "better-sqlite3";
import { activeNetwork, databasePath } from "./path.ts";
import type { Sqlite } from "./sqlite.ts";

/** Keyed by file, so two networks (or a changed path) never share a connection. */
const connections = new Map<string, Sqlite>();

/** The app's read-only connection to a network's index, one per file per process; the indexer writes through its own (openSqlite). */
export function readDb(network: NetworkId = activeNetwork()): Sqlite {
  const path = databasePath(network);
  let connection = connections.get(path);
  if (!connection) {
    connection = new Database(path, { readonly: true, fileMustExist: true });
    connection.pragma("busy_timeout = 5000");
    connections.set(path, connection);
  }
  return connection;
}

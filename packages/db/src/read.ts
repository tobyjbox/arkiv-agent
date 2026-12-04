import type { NetworkId } from "@arkiv-agent/core";
import Database from "better-sqlite3";
import { activeNetwork, databasePath } from "./path.ts";
import type { Sqlite } from "./sqlite.ts";

const connections = new Map<NetworkId, Sqlite>();

/** The app's read-only connection to a network's index, one per process; the indexer writes through its own (openSqlite). */
export function readDb(network: NetworkId = activeNetwork()): Sqlite {
  let connection = connections.get(network);
  if (!connection) {
    connection = new Database(databasePath(network), { readonly: true, fileMustExist: true });
    connection.pragma("busy_timeout = 5000");
    connections.set(network, connection);
  }
  return connection;
}

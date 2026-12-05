// The network picker's status line for each network (design/08 §1, menu), from that network's own
// index. It follows the sync indicator's rules (lib/sync-state.ts), so the two never disagree on one
// page: an index that hasn't synced for OFFLINE_AFTER_S is "Not updating", not "Live" (T06 Q5).

import { OFFLINE_AFTER_S } from "./sync-state";

type History = { state: "complete" | "loading" | "not-built"; percent?: number };
type Cursor = { indexedBlock: number; syncedAtMs: number } | null;

export function pickerStatus(history: History, cursor: Cursor, now = Date.now()): string {
  if (history.state === "not-built") return "Index not built";
  if (history.state === "loading") return `History loading · ${Math.floor(history.percent ?? 0)}%`;
  if (!cursor) return "Live";
  const block = `block ${cursor.indexedBlock.toLocaleString("en-US")}`;
  return now - cursor.syncedAtMs > OFFLINE_AFTER_S * 1000 ? `Not updating · ${block}` : `Live · ${block}`;
}

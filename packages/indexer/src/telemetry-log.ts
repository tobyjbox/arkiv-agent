import { appendFile, mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { type NetworkId, redactKeys } from "@arkiv-agent/core";
import type { DecodeMetrics } from "./decode-metrics.ts";

export type IndexerSnapshot = {
  chainHead: string;
  indexedBlock: string;
  liveRecords: number;
  queuedRecords: number;
  decode: ReturnType<DecodeMetrics["takeWindow"]>;
};

type TelemetryEvent =
  | { event: "start"; mode: "watch" | "once"; indexedBlock: string }
  | ({ event: "status" } & IndexerSnapshot)
  | { event: "retry"; step: string; backoffMs: number; error: unknown };

const RETENTION_DAYS = 7;
const MAX_PENDING_WRITES = 64;

function retrySummary(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const firstLine = message.split(/\r?\n/, 1)[0] ?? "";
  return redactKeys(firstLine.replace(/\b(?:https?|wss?):\/\/[^\s<>"']+/gi, "<url>")).slice(0, 400);
}

/** Append one file per network and UTC day. Filesystem failures only affect the log. */
export function createTelemetryLog(network: NetworkId, directory: string, warn = console.warn) {
  const prefix = `${network}-`;
  let lastDay: string | undefined;
  let tail = Promise.resolve();
  let waiting = 0;
  let isClosing = false;
  let warned = false;

  const warnOnce = () => {
    if (warned) return;
    warned = true;
    warn(`${network}: telemetry file logging is unavailable or delayed. Terminal output continues.`);
  };

  async function prune(day: string) {
    const cutoff = new Date(`${day}T00:00:00.000Z`);
    cutoff.setUTCDate(cutoff.getUTCDate() - (RETENTION_DAYS - 1));
    const firstKept = `${prefix}${cutoff.toISOString().slice(0, 10)}.jsonl`;
    const names = await readdir(directory, { withFileTypes: true });
    for (const entry of names) {
      if (entry.isFile() && entry.name.startsWith(prefix) &&
          /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(entry.name.slice(prefix.length)) && entry.name < firstKept) {
        await rm(join(directory, entry.name), { force: true });
      }
    }
  }

  return {
    record(event: TelemetryEvent, at = new Date()) {
      if (isClosing) return;
      if (waiting >= MAX_PENDING_WRITES) { warnOnce(); return; }
      const timestamp = at.toISOString();
      const day = timestamp.slice(0, 10);
      const data = event.event === "retry" ? { ...event, error: retrySummary(event.error) } : event;
      const line = JSON.stringify({ timestamp, network, ...data }) + "\n";
      waiting++;
      tail = tail.then(async () => {
        if (lastDay !== day) await mkdir(directory, { recursive: true, mode: 0o700 });
        await appendFile(join(directory, `${prefix}${day}.jsonl`), line, { mode: 0o600 });
        if (lastDay !== day) {
          await prune(day);
          lastDay = day;
        }
      }).catch(() => {
        lastDay = undefined;
        warnOnce();
      }).finally(() => { waiting--; });
    },
    flush: () => tail,
    close() {
      isClosing = true;
      return tail;
    },
  };
}

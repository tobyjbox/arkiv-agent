import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { createDecodeMetrics } from "../src/decode-metrics.ts";
import { createTelemetryLog } from "../src/telemetry-log.ts";

const beforeMidnight = new Date("2026-12-05T23:59:59.999Z");
const midnight = new Date("2026-12-06T00:00:00.000Z");
const start = { event: "start", mode: "watch", indexedBlock: "123" } as const;

async function withLogDirectory(test: (directory: string) => Promise<void>) {
  const directory = await mkdtemp(join(tmpdir(), "arkiv-telemetry-"));
  try {
    await test(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function rows(directory: string, name: string): Promise<unknown[]> {
  const raw = await readFile(join(directory, name), "utf8");
  expect(raw.endsWith("\n")).toBe(true);
  return raw.trimEnd().split("\n").map((line) => JSON.parse(line) as unknown);
}

it("keeps network logs separate, rotates at UTC midnight, and appends on restart", async () => {
  await withLogDirectory(async (directory) => {
    const rabdi = createTelemetryLog("rabdi", directory);
    const tiramisu = createTelemetryLog("tiramisu", directory);
    const metrics = createDecodeMetrics(() => 0);
    metrics.written();
    metrics.reused();
    const snapshot = {
      event: "status", chainHead: "9999999999999999", indexedBlock: "123",
      liveRecords: 50, queuedRecords: 30, decode: metrics.takeWindow(),
    } as const;
    rabdi.record(start, beforeMidnight);
    tiramisu.record(start, beforeMidnight);
    rabdi.record(snapshot, midnight);
    await Promise.all([rabdi.close(), tiramisu.close()]);

    const restarted = createTelemetryLog("rabdi", directory);
    restarted.record(start, midnight);
    await restarted.close();
    expect((await readdir(directory)).sort()).toEqual(["rabdi-2026-12-05.jsonl", "rabdi-2026-12-06.jsonl", "tiramisu-2026-12-05.jsonl"]);
    expect(await rows(directory, "rabdi-2026-12-06.jsonl")).toEqual([
      { timestamp: midnight.toISOString(), network: "rabdi", ...snapshot },
      { timestamp: midnight.toISOString(), network: "rabdi", ...start },
    ]);
    expect(await rows(directory, "tiramisu-2026-12-05.jsonl")).toEqual([
      { timestamp: beforeMidnight.toISOString(), network: "tiramisu", ...start },
    ]);
  });
});

it("prunes only older daily files for its network and redacts retry details", async () => {
  await withLogDirectory(async (directory) => {
    for (const name of ["rabdi-2026-11-29.jsonl", "rabdi-2026-11-30.jsonl", "tiramisu-2026-11-29.jsonl", "rabdi-summary.jsonl"]) {
      await writeFile(join(directory, name), "");
    }
    await mkdir(join(directory, "rabdi-2026-11-28.jsonl"));
    vi.stubEnv("ARKIV_RABDI_ACCESS_KEY", "test-rabdi-key");
    try {
      const log = createTelemetryLog("rabdi", directory);
      log.record({ event: "retry", step: "decode", backoffMs: 4000, error: "test-rabdi-key failed at https://rpc.invalid/test-rabdi-key\nRequest body: internal details" }, midnight);
      await log.close();
      expect((await readdir(directory)).sort()).toEqual([
        "rabdi-2026-11-28.jsonl", "rabdi-2026-11-30.jsonl", "rabdi-2026-12-06.jsonl",
        "rabdi-summary.jsonl", "tiramisu-2026-11-29.jsonl",
      ]);
      expect(await rows(directory, "rabdi-2026-12-06.jsonl")).toEqual([{
        timestamp: midnight.toISOString(), network: "rabdi", event: "retry", step: "decode",
        backoffMs: 4000, error: "<key> failed at <url>",
      }]);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

it("warns once on filesystem errors and recovers when the directory becomes writable", async () => {
  await withLogDirectory(async (directory) => {
    const blockedDirectory = join(directory, "logs");
    await writeFile(blockedDirectory, "");
    const warn = vi.fn();
    const log = createTelemetryLog("rabdi", blockedDirectory, warn);
    log.record(start, midnight);
    log.record(start, midnight);
    await log.flush();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("Terminal output continues"));
    await rm(blockedDirectory);
    log.record(start, midnight);
    await log.close();
    expect(await rows(blockedDirectory, "rabdi-2026-12-06.jsonl")).toHaveLength(1);
  });
});

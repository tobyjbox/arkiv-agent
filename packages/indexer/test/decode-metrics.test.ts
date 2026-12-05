import { expect, it } from "vitest";
import { createCalldataCache } from "../src/calldata-cache.ts";
import { createDecodeMetrics } from "../src/decode-metrics.ts";

it("retains the newest backfill inputs within the memory and entry budgets", () => {
  const letters = createCalldataCache({ maxBytes: 34, maxEntries: 2 });
  letters.remember(new Map([["0x01", "0xa1"], ["0x02", "0xa2"], ["0x03", "0xa3"]]));
  expect(letters.get("0x01")).toBeUndefined();
  expect(letters.get("0x02")).toBe("0xa2");
  letters.remember(new Map([["0x04", "0x123456789a"], ["0x05", "0x1234567890abcdef"]]));
  expect(letters.get("0x03")).toBeUndefined();
  expect(letters.get("0x04")).toBe("0x123456789a");
  expect(letters.get("0x05")).toBeUndefined();
});

it("measures overlapping RPC wait once and carries in-flight time across reporting windows", async () => {
  let now = 0;
  const metrics = createDecodeMetrics(() => now);
  const a = Promise.withResolvers<void>();
  const b = Promise.withResolvers<void>();
  const first = metrics.rpc(() => a.promise);
  now = 5_000;
  const second = metrics.rpc(() => b.promise);
  now = 15_000;
  a.resolve();
  await first;
  metrics.written();
  now = 30_000;
  expect(metrics.takeWindow()).toMatchObject({
    written: 1, recordsPerMinute: 2, rpcReads: 1, rpcWaitMs: 30_000, averageRpcMs: 15_000,
  });
  now = 40_000;
  b.resolve();
  await second;
  now = 60_000;
  expect(metrics.takeWindow()).toMatchObject({
    written: 0, recordsPerMinute: 0, rpcReads: 1, rpcWaitMs: 10_000, averageRpcMs: 35_000,
  });
});

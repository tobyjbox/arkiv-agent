import { describe, expect, it } from "vitest";
import { payloadCopy } from "./payload-copy";

const loaded = (payload: unknown, at = 1_000) => ({ kind: "done" as const, result: { state: "loaded" as const, payload } as never, at });

describe("seeded payload copy (design/11 §4, QA T04 U5)", () => {
  it("names the network while loading, when slow and when failed", () => {
    expect(payloadCopy({ kind: "loading", isSlow: false }, "Sorbet")).toBe("Reading contract source from Sorbet…");
    expect(payloadCopy({ kind: "loading", isSlow: true }, "Sorbet")).toBe("Still reading from Sorbet's node. Large records can take a while.");
    expect(payloadCopy({ kind: "failed" }, "Sorbet")).toBe("Couldn't read this record's contract source from Sorbet.");
    expect(payloadCopy({ kind: "cancelled" }, "Sorbet")).toBe("Not loaded.");
  });

  it("gives size, gzip and when it was read", () => {
    const p = { ok: true, bytes: 2_991, decodedBytes: 9_000, text: "pragma solidity", truncated: false };
    expect(payloadCopy(loaded(p), "Sorbet", 2_000)).toBe("Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet just now");
    expect(payloadCopy(loaded(p), "Sorbet", 1_000 + 4 * 60_000)).toBe("Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet 4 min ago");
  });

  it("covers binary, bad gzip, no payload and a record that's gone", () => {
    expect(payloadCopy(loaded({ ok: true, bytes: 500, decodedBytes: 500, text: null, truncated: false }), "Sorbet", 1_000)).toBe("Binary payload · 500 bytes, not shown as text · read from Sorbet just now");
    expect(payloadCopy(loaded({ ok: false, bytes: 2_048, reason: "not gzip" }), "Sorbet")).toBe("The payload isn't valid gzip, so ArkivAgent can't show it as text (2.0 KB).");
    expect(payloadCopy(loaded(null), "Sorbet")).toBe("This record has no payload.");
    expect(payloadCopy({ kind: "done", result: { state: "gone" }, at: 0 }, "Sorbet")).toBe("This record isn't on Sorbet any more.");
  });
});

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { seedSummary, seedView } from "./seed-summary";

describe("seed summary accessor (T12, T06)", () => {
  it("gives nothing on networks that aren't genesis-seeded", () => {
    expect(seedView("tiramisu", { state: "built", seeded: 1, asOfBlock: 1 }, 5)).toBeNull();
    expect(seedView("rabdi", null, 5)).toBeNull();
  });

  it("reports a missing summary with the written count, and passes a summary through", () => {
    expect(seedView("sorbet", null, 123)).toEqual({ state: "missing", written: 123 });
    expect(seedView("sorbet", { state: "importing", done: 1, total: 4, asOfBlock: 9 }, null)).toEqual({ state: "importing", done: 1, total: 4, asOfBlock: 9, written: null });
    expect(seedView("sorbet", { state: "built", seeded: 7, asOfBlock: 9 }, 3)).toEqual({ state: "built", seeded: 7, asOfBlock: 9, written: 3 });
  });

  afterEach(() => { delete process.env.ARKIV_SEED_DIR; });
  const seedDirWith = (files: Record<string, object>) => {
    const dir = mkdtempSync(join(tmpdir(), "arkiv-agent-seed-summary-"));
    mkdirSync(join(dir, "sorbet"));
    for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, "sorbet", name), JSON.stringify(body));
    process.env.ARKIV_SEED_DIR = dir;
  };

  it("is null before any import (T06)", () => {
    seedDirWith({});
    expect(seedSummary("sorbet")).toBeNull();
  });

  it("is importing while a run writes progress, and built from the profile's exact counts (T06)", () => {
    seedDirWith({ "seed-run-progress.json": { block: "1882500", total: 15_712_216, done: 400_000, pages: 2_000, startedAt: "", updatedAt: "" } });
    expect(seedSummary("sorbet")).toEqual({ state: "importing", done: 400_000, total: 15_712_216, asOfBlock: 1_882_500 });
    seedDirWith({
      "seed-run-progress.json": { block: "1882500", total: 15_712_216, done: 15_712_156, pages: 1, startedAt: "", updatedAt: "" },
      "seed-profile.json": { version: 1, network: "sorbet", block: "1882500", generatedAt: "", run: {}, datasets: [{ records: 15_000_000 }, { records: 712_156 }] },
    });
    expect(seedSummary("sorbet")).toEqual({ state: "built", seeded: 15_712_156, asOfBlock: 1_882_500 });
  });

  it("stays importing on a partial preview profile (T06, A54)", () => {
    seedDirWith({ "seed-profile.json": { version: 1, network: "sorbet", block: "1882720", generatedAt: "", run: {}, partial: { done: 14_675_292, total: 15_712_156 }, datasets: [{ records: 14_675_292 }] } });
    expect(seedSummary("sorbet")).toEqual({ state: "importing", done: 14_675_292, total: 15_712_156, asOfBlock: 1_882_720 });
  });
});

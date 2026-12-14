import { mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Dataset } from "@arkiv-agent/catalogue";
import type { DecodeProject } from "@arkiv-agent/decode";
import { openSqlite } from "@arkiv-agent/db";
import { describe, expect, it } from "vitest";
import { baselineVocabulary, benchProjects, CLASSIFIERS, classifyAll, snapshot } from "../src/classify-bench.ts";
import { aggregateMs, type BenchRow, candidateAggregateMs, inScope, metricsTable, type NetworkReport, networkMarkdown, signed, summarise, transitions } from "../src/classify-bench-metrics.ts";
import { tempDb } from "./helpers.ts";

const row = (id: string, baseline: string, candidate: string, live = 1, seeded = false): BenchRow => ({ id, live, seeded, baseline, candidate });

describe("summarise (classification-enhance S1b)", () => {
  it("counts projects, live records, classified, unclear and finance per side", () => {
    const rows = [row("a", "finance", "finance", 10), row("b", "unclear", "marketplace", 5), row("c", "unclear", "unclear", 1), row("d", "game", "finance", 2)];
    expect(summarise(rows, "baseline")).toEqual({ projects: 4, live: 18, classified: 2, unclear: 2, finance: 1, byArchetype: { finance: 1, game: 1, unclear: 2 } });
    expect(summarise(rows, "candidate")).toEqual({ projects: 4, live: 18, classified: 3, unclear: 1, finance: 2, byArchetype: { finance: 2, marketplace: 1, unclear: 1 } });
  });

  it("is all zeros for no projects", () => {
    expect(summarise([], "baseline")).toEqual({ projects: 0, live: 0, classified: 0, unclear: 0, finance: 0, byArchetype: {} });
  });
});

describe("transitions", () => {
  it("counts changes, unclear to classified and back, in off-diagonal cells, most projects first", () => {
    const t = transitions([
      row("a", "unclear", "finance", 3), row("b", "unclear", "finance", 4), row("c", "finance", "marketplace", 7),
      row("d", "agents", "unclear", 1), row("e", "game", "game", 9),
    ]);
    expect(t.changed).toBe(4);
    expect(t.nowClassified).toBe(2);
    expect(t.nowUnclear).toBe(1);
    expect(t.table).toEqual([
      { from: "unclear", to: "finance", projects: 2, live: 7 },
      { from: "agents", to: "unclear", projects: 1, live: 1 },
      { from: "finance", to: "marketplace", projects: 1, live: 7 },
    ]);
  });

  it("is empty when both classifiers agree, and the order of rows doesn't matter", () => {
    const rows = [row("a", "unclear", "finance"), row("b", "game", "civic"), row("c", "civic", "game")];
    expect(transitions(rows.map((r) => ({ ...r, candidate: r.baseline })))).toEqual({ changed: 0, nowClassified: 0, nowUnclear: 0, table: [] });
    expect(transitions([...rows].reverse())).toEqual(transitions(rows));
  });
});

describe("scopes and runtime", () => {
  it("reports genesis-seeded projects apart from written ones", () => {
    const rows = [row("a", "files", "files", 100, true), row("b", "unclear", "unclear", 2)];
    expect(inScope(rows, "seeded").map((r) => r.id)).toEqual(["a"]);
    expect(inScope(rows, "written").map((r) => r.id)).toEqual(["b"]);
    expect(inScope(rows, "all")).toHaveLength(2);
  });

  it("sums the aggregate run and swaps the candidate's classify time in for its estimate", () => {
    const t = { catalogueMs: 1000, decodeMs: 500, pulseMs: 200, costMs: 300, baselineClassifyMs: 20, candidateClassifyMs: 120 };
    expect(aggregateMs(t)).toBe(2000);
    expect(candidateAggregateMs(t)).toBe(2100);
    expect([signed(3), signed(-2), signed(0)]).toEqual(["+3", "-2", "0"]);
  });

  it("renders the Phase 5 table with differences", () => {
    const report = {
      rows: [row("a", "unclear", "finance", 5), row("b", "finance", "finance", 1)],
      timings: { catalogueMs: 1000, decodeMs: 0, pulseMs: 0, costMs: 0, baselineClassifyMs: 10, candidateClassifyMs: 30 }, peakRssMb: 512,
    } as unknown as NetworkReport;
    const table = metricsTable(report, "all");
    expect(table).toContain("| Unclear projects | 1 | 0 | -1 |");
    expect(table).toContain("| Finance projects | 1 | 2 | +1 |");
    expect(table).toContain("| Previously unclear projects now classified |  | 1 |  |");
    expect(table).toContain("| Total aggregate runtime | 1.0 s | 1.0 s (est.) | +20 ms |");
    expect(table).toContain("| Classification runtime | 10.0 ms | 30.0 ms | +20 ms |");
    expect(table).toContain("| Peak memory | 512 MB | 512 MB | same run |");
  });

  it("gives seeded and written projects their own tables only on a network with seeded ones", () => {
    const base = { network: "x", indexedBlock: 1, snapshot: { sha256: "0".repeat(64), bytes: 1 }, seedProfile: null, classifiers: { baseline: "b", candidate: "b" },
      sampling: { baseline: {}, candidate: {} }, baselineMismatches: 0, timings: { catalogueMs: 0, decodeMs: 0, pulseMs: 0, costMs: 0, baselineClassifyMs: 0, candidateClassifyMs: 0 }, peakRssMb: 1, coverage: [] };
    const seeded = networkMarkdown({ ...base, rows: [row("a", "registry", "registry", 9, true)] });
    expect(seeded).toContain("### x: genesis-seeded projects");
    expect(seeded).toContain("### x: written projects");
    const written = networkMarkdown({ ...base, rows: [row("a", "registry", "registry")] });
    expect(written).not.toContain("genesis-seeded projects");
    expect(written).not.toContain("written projects");
  });
});

const dataset = (id: string, label: string, extra: Partial<Dataset> = {}) => ({
  id, project: { method: "label", label }, discriminator: null, schema: [], isLoadGenerator: false, ...extra,
}) as unknown as Dataset;

describe("benchProjects and the baseline", () => {
  it("groups datasets by project as the decode does: load generators out, seeded copies win", () => {
    const catalogue = [dataset("d1", "alpha"), dataset("d2", "alpha"), dataset("load", "alpha", { isLoadGenerator: true }), dataset("s1", "seedy")];
    const seeded = [dataset("s1", "seedy", { seeded: {} } as unknown as Partial<Dataset>)];
    const projects = benchProjects([{ id: "label:alpha", label: "alpha", isLabel: true, live: 3 }, { id: "label:seedy", label: "seedy", isLabel: true, live: 9 }] as DecodeProject[], catalogue, seeded);
    expect(projects.map((p) => [p.id, p.datasets.map((d) => d.id), p.seeded])).toEqual([["label:alpha", ["d1", "d2"], false], ["label:seedy", ["s1"], true]]);
  });

  it("classifies by the production vocabulary: label, discriminator values and field names", () => {
    const p = {
      id: "label:canton", label: "canton", isLabel: true, seeded: false, live: 1,
      datasets: [dataset("d", "canton", { discriminator: { attr: "kind", value: "quotecheck" }, schema: [{ name: "venue" }, { name: "sizes" }] } as unknown as Partial<Dataset>)],
    };
    expect(baselineVocabulary(p)).toEqual(["canton", "quotecheck", "venue", "sizes"]);
    const { purposes } = classifyAll([p], CLASSIFIERS.baseline!);
    expect(purposes.get("label:canton")!.archetype).toBe("unclear");
  });
});

describe("snapshot", () => {
  it("copies an index with sqlite3 .backup and leaves the source untouched", () => {
    const { db, path } = tempDb();
    db.prepare(`INSERT INTO "SyncState" (id, chainId, genesisHash, indexedBlock, chainHead, syncedAtMs) VALUES (1, 1, '0x0', 42, 42, 0)`).run();
    db.pragma("wal_checkpoint(TRUNCATE)");
    const before = statSync(path).mtimeMs;
    const dest = join(mkdtempSync(join(tmpdir(), "arkiv-agent-bench-")), "copy.db");
    snapshot(path, dest);
    expect((openSqlite(dest).prepare(`SELECT indexedBlock FROM "SyncState"`).get() as { indexedBlock: number }).indexedBlock).toBe(42);
    expect(statSync(path).mtimeMs).toBe(before);
  });
});

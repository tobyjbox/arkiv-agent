import { describe, expect, it } from "vitest";
import type { DatasetRow } from "./catalogue";
import { applyView, matchesQuery, viewFromParams, viewToParams } from "./catalogue-filter";

const row = (inferred: boolean): DatasetRow => ({
  name: "alert", description: null, fields: [{ name: "level", type: "str" }],
  project: {
    label: "0x532c4f00000000000000000000000000000b047", method: "creator", labelAttr: null, isPrefix: false, confidence: 0.6, conflictWallets: null,
    ...(inferred ? { inferred: { name: "Lookout", token: "lookout", from: "dataset-prefix" as const, confidence: 0.85, examples: [], agree: 3, of: 3, sharedWith: 0 } } : {}),
  },
}) as unknown as DatasetRow;

describe("matchesQuery with inferred names (design/10 Search)", () => {
  it("finds a project by its inferred name, with or without the ≈, and by its wallet", () => {
    for (const q of ["Lookout", "≈ look", "0x532c", "b047"]) expect(matchesQuery(row(true), q)).toBe(true);
  });
  it("never matches the word inferred, nor a name below the threshold", () => {
    expect(matchesQuery(row(true), "inferred")).toBe(false);
    expect(matchesQuery(row(false), "lookout")).toBe(false);
  });
});

it("round-trips valid domains and combines them with project filters", () => {
  const a = { ...row(true), id: "a", domain: "finance" as const };
  const b = { ...a, id: "b", domain: "game" as const };
  const c = { ...a, id: "c", project: { ...a.project, label: "another-project" } };
  const view = viewFromParams(new URLSearchParams({ project: a.project.label, domain: "finance,not-a-domain" }));
  expect(view.domain).toEqual(["finance"]);
  expect(viewFromParams(new URLSearchParams(viewToParams(view)))).toEqual(view);
  expect(applyView([a, b, c], view, () => 0).map((entry) => entry.id)).toEqual(["a"]);
});

describe("Hide load generators toggle (T02, A48)", async () => {
  const { cataloguePage } = await import("./catalogue");
  const dataset = (id: string, isLoadGenerator: boolean, project = "p") => ({
    ...row(false), id, name: id, isLoadGenerator, domain: "unclear", ownership: "single", contentTypes: [], lastWriteBlock: 100, writes24h: 0, liveCount: 1,
    project: { ...row(false).project, label: project },
  }) as unknown as DatasetRow;
  const data = { summary: { syncedAt: null, chainHead: 100 }, rows: [dataset("a", false), dataset("gen1", true), dataset("gen2", true, "q")] } as never;

  it("hides by default, shows with lg=1, and round-trips both ways through the URL", () => {
    const hidden = viewFromParams(new URLSearchParams(""));
    expect(hidden.showLoadGen).toBe(false);
    const shown = { ...hidden, showLoadGen: true };
    expect(viewToParams(shown)).toBe("lg=1");
    expect(viewFromParams(new URLSearchParams(viewToParams(shown)))).toEqual(shown);
    expect(viewToParams(hidden)).toBe("");
  });

  it("counts the load generators the toggle hides or shows, under the other filters", () => {
    const hidden = cataloguePage(data, new URLSearchParams(""));
    expect([hidden.total, hidden.loadGenerators]).toEqual([1, 2]);
    const shown = cataloguePage(data, new URLSearchParams("lg=1"));
    expect([shown.total, shown.loadGenerators]).toEqual([3, 2]);
    expect(cataloguePage(data, new URLSearchParams("lg=1&project=q")).loadGenerators).toBe(1);
  });
});

it("accepts Betting and predictions as a domain filter (classification-enhance S4)", () => {
  const a = { ...row(true), id: "a", domain: "betting" as const };
  const b = { ...a, id: "b", domain: "finance" as const };
  const view = viewFromParams(new URLSearchParams({ domain: "betting" }));
  expect(view.domain).toEqual(["betting"]);
  expect(applyView([a, b], view, () => 0).map((entry) => entry.id)).toEqual(["a"]);
});

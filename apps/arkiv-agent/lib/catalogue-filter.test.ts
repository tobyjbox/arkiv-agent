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

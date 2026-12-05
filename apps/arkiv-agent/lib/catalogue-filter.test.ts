import { describe, expect, it } from "vitest";
import type { DatasetRow } from "./catalogue";
import { matchesQuery } from "./catalogue-filter";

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

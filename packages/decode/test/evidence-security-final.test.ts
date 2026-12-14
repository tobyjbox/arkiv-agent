// Security T13 (classification-enhance S5b final) repro. `it.fails` marks a current gap: flip it to `it`
// once the fix lands.
import { describe, expect, it } from "vitest";
import { previewTerms } from "../src/evidence.ts";

describe("payload keys (S13-L1)", () => {
  it.fails("a payload key that is a person's name yields no evidence", () => {
    const out = previewTerms("d", ['{"aliceSmith":"x","bobJones":1}']).terms.map((t) => t.term);
    expect(out.filter((t) => ["alice", "smith", "bob", "jone"].includes(t))).toEqual([]);
  });
});

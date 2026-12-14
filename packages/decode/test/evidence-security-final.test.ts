// Security T13 (classification-enhance S5b final) repro, fixed in T11: payload keys and column headers keep known words only.
import { describe, expect, it } from "vitest";
import { previewTerms } from "../src/evidence.ts";

describe("payload keys (S13-L1)", () => {
  it("a payload key that is a person's name yields no evidence", () => {
    const out = previewTerms("d", ['{"aliceSmith":"x","bobJones":1}']).terms.map((t) => t.term);
    expect(out.filter((t) => ["alice", "smith", "bob", "jone"].includes(t))).toEqual([]);
  });
});

describe("payload keys still count when the classifier knows them", () => {
  it("keeps vocabulary and rule words from keys and column headers", () => {
    const out = previewTerms("d", ['{"searcherAddr":"x","extractedValue":1,"aliceSmith":2}', '{"columns":["victim","bobJones"]}']).terms.map((t) => `${t.source}:${t.term}`);
    expect(out).toEqual(expect.arrayContaining(["payload-key:searcher", "payload-key:extracted", "payload-column:victim"]));
    expect(out.some((t) => /alice|smith|bob|jone/.test(t))).toBe(false);
  });
});

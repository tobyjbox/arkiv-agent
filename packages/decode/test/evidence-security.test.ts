// Security T06 (classification-enhance S5b early) repros. `it.fails` marks a current gap: each turns red
// once the fix lands, so flip it to `it` then.
import { describe, expect, it } from "vitest";
import { payloadKeys } from "../src/payload-keys.ts";
import { previewTerms } from "../src/evidence.ts";
import { terms } from "../src/terms.ts";

const hexish = (t: string) => /^x?[a-f]+$/.test(t) && t.length >= 4;

describe("term allow-list (S6-M1)", () => {
  it.fails("drops an address or hash whole, not as letter fragments", () => {
    expect(terms("0xdeadbeefcafe1234abcd")).toEqual([]);
  });
  it.fails("a payload key that is an address yields no evidence", () => {
    const { terms: out } = previewTerms("d", ['{"0xdeadbeefcafe1234abcd":1}']);
    expect(out.filter((t) => hexish(t.term))).toEqual([]);
  });
  it.fails("an email in a payload column yields no evidence", () => {
    const { terms: out } = previewTerms("d", ['{"columns":["alice.smith@acme.com"]}']);
    expect(out.map((t) => t.term)).toEqual([]);
  });
  it.fails("a content id (CID) yields no evidence", () => {
    expect(terms("QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG")).toEqual([]);
  });
});

describe("scanner bounds (S6-L1)", () => {
  it.fails("stays linear on deep nesting beyond the 256-byte preview", () => {
    const input = "{".repeat(20_000) + '"b":'.repeat(5_000);
    const t = performance.now();
    payloadKeys(input);
    expect(performance.now() - t).toBeLessThan(50);
  });
  it("keeps no values and stops at depth 3 on a real-size preview", () => {
    const r = payloadKeys('{"a":{"b":{"c":{"d":1}}},"columns":["x","y"],"e":"secret"}');
    expect(r.keys).toEqual(["a", "b", "c", "columns", "e"]);
    expect(r.columns).toEqual(["x", "y"]);
  });
});

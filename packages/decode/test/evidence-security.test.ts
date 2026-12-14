// Security T06 (classification-enhance S5b early) repros, fixed in T05 (S3): they were `it.fails` until
// the S6-M1 and S6-L1 fixes landed.
import { describe, expect, it } from "vitest";
import { payloadKeys } from "../src/payload-keys.ts";
import { previewTerms } from "../src/evidence.ts";
import { terms } from "../src/terms.ts";

const hexish = (t: string) => /^x?[a-f]+$/.test(t) && t.length >= 4;

describe("term allow-list (S6-M1)", () => {
  it("drops an address or hash whole, not as letter fragments", () => {
    expect(terms("0xdeadbeefcafe1234abcd")).toEqual([]);
  });
  it("a payload key that is an address yields no evidence", () => {
    const { terms: out } = previewTerms("d", ['{"0xdeadbeefcafe1234abcd":1}']);
    expect(out.filter((t) => hexish(t.term))).toEqual([]);
  });
  it("an email in a payload column yields no evidence", () => {
    const { terms: out } = previewTerms("d", ['{"columns":["alice.smith@acme.com"]}']);
    expect(out.map((t) => t.term)).toEqual([]);
  });
  it("keeps only header-shaped column items: no spaces, at most 32 characters (S3)", () => {
    const { terms: out } = previewTerms("d", ['{"columns":["John Smith","edge_net_bps","a_very_long_header_name_over_the_limit"]}']);
    // S13-L1: headers keep known words only, so `net` (not in the vocabulary) goes too.
    expect(out.map((t) => t.term)).toEqual(["edge", "bps"]);
  });
  it("a content id (CID) yields no evidence", () => {
    expect(terms("QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG")).toEqual([]);
  });
});

describe("scanner bounds (S6-L1)", () => {
  it("stays linear on deep nesting beyond the 256-byte preview", () => {
    const input = "{".repeat(20_000) + '"b":'.repeat(5_000);
    const t = performance.now();
    payloadKeys(input);
    expect(performance.now() - t).toBeLessThan(50);
  });
  it("stops at depth 3 on a real-size preview; a string value is returned only with its key", () => {
    const r = payloadKeys('{"a":{"b":{"c":{"d":1}}},"columns":["x","y"],"e":"secret"}');
    expect(r.keys).toEqual(["a", "b", "c", "columns", "e"]);
    expect(r.columns).toEqual(["x", "y"]);
    expect(r.values).toEqual([{ key: "e", value: "secret" }]);
  });
  it("evidence keeps only known vocabulary words from payload values and plain text (option c)", () => {
    const json = '{"kind":"swap","note":"loan","owner":"alice","status":"secretword","ref":"invoice","x":"invoice'; // last value cut
    const { terms: t } = previewTerms("d1", [json, "Patient alice visited; dose given", "0xffd8ffe000104a464946"]);
    const values = t.filter((x) => x.source === "payload-value").map((x) => x.term).sort();
    expect(values).toEqual(["blob", "dose", "patient", "swap"]);
  });
});

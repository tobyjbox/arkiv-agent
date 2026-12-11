import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DECODED_MAX_BYTES, decodePayload, PAYLOAD_MAX_BYTES, PREVIEW_CHARS, seededQuery, seededQueryFor, withSeededRecords } from "./seeded";

const hex = (b: Buffer) => `0x${b.toString("hex")}`;

describe("seeded payloads (T06)", () => {
  it("gunzips text and cuts the preview", () => {
    const text = "x".repeat(PREVIEW_CHARS + 10);
    expect(decodePayload(hex(gzipSync(text)), "gzip")).toMatchObject({ ok: true, decodedBytes: text.length, text: "x".repeat(PREVIEW_CHARS), truncated: true });
    expect(decodePayload(hex(Buffer.from("plain")), null)).toMatchObject({ ok: true, text: "plain", truncated: false });
  });

  it("shows binary as size only, and refuses oversized, bomb and broken payloads", () => {
    expect(decodePayload(hex(gzipSync(Buffer.from([0xff, 0xfe, 0x00, 0x80]))), "gzip")).toMatchObject({ ok: true, text: null, decodedBytes: 4 });
    expect(decodePayload(`0x${"00".repeat(PAYLOAD_MAX_BYTES + 1)}`, null)).toEqual({ ok: false, bytes: PAYLOAD_MAX_BYTES + 1, reason: "too large" });
    expect(decodePayload(hex(gzipSync(Buffer.alloc(DECODED_MAX_BYTES + 1))), "gzip")).toMatchObject({ ok: false, reason: "decoded too large" });
    expect(decodePayload(hex(Buffer.from("not gzip")), "gzip")).toMatchObject({ ok: false, reason: "not gzip" });
  });

  it("queries a seeded dataset by its discriminator among genesis records", () => {
    expect(seededQuery({ discriminator: { name: "kind", value: "code" } })).toBe("$createdAt = u64(0) AND kind = str('code')");
    expect(seededQuery({ discriminator: null })).toBeNull();
  });

  describe("chain-supplied discriminators (security T07 L2)", () => {
    const q = (name: string, value: string) => seededQueryFor({ discriminator: { name, value } });

    it("builds the query for names in the SDK grammar, dots and dashes included", () => {
      expect(q("arkiv.schema", "sourcify-arkiv.upload.v1")).toEqual({ query: "$createdAt = u64(0) AND arkiv.schema = str('sourcify-arkiv.upload.v1')" });
      expect(q("project_id", "x")).toHaveProperty("query");
    });

    it("refuses a crafted name instead of putting it into the query", () => {
      for (const name of ["kind = str('code') OR $owner", "kind) OR (1", "$createdAt", "1kind", "", "a b", "k".repeat(33), "kínd"]) {
        expect(q(name, "code")).toEqual({ skip: "unsafe name" });
      }
    });

    it("doubles quotes in a value, as the SDK does, so it can't close the literal", () => {
      expect(q("kind", "x') OR kind = str('y")).toEqual({ query: "$createdAt = u64(0) AND kind = str('x'') OR kind = str(''y')" });
      expect(q("kind", "it's")).toEqual({ query: "$createdAt = u64(0) AND kind = str('it''s')" });
    });

    it("refuses a value a str can't hold: control characters or over 128 bytes", () => {
      expect(q("kind", "a\nb")).toEqual({ skip: "unsafe value" });
      expect(q("kind", "a\u007f")).toEqual({ skip: "unsafe value" });
      expect(q("kind", "é".repeat(65))).toEqual({ skip: "unsafe value" });
      expect(q("kind", "é".repeat(64))).toHaveProperty("query");
    });

    it("skips the live list and says so, without calling the node", async () => {
      const dataset = { id: "abc", discriminator: { name: "kind) OR (1", value: "x" }, seeded: { block: 1, records: 5, medianPayloadBytes: null, profiledAt: "" } } as never;
      await expect(withSeededRecords("sorbet", { dataset, records: [] })).resolves.toEqual({ dataset, records: [], seededSkipped: true });
    });
  });
});

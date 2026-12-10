import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DECODED_MAX_BYTES, decodePayload, PAYLOAD_MAX_BYTES, PREVIEW_CHARS, seededQuery } from "./seeded";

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
});

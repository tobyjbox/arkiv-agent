// Page tokens are opaque to callers and carry where the next page starts: Tiramisu's node cursor
// plus the block it is bound to, or Rabdi's offset. Each token also carries a fingerprint of the
// request it came from, so a token reused with another query, field list or page size is refused
// here instead of by the node (which answers "cursor belongs to a different query").
import { createHash } from "node:crypto";
import { z } from "zod";

export type Position = { mode: "cursor"; cursor: string; block: bigint } | { mode: "offset"; offset: number };

const Fp = z.string().length(12);
const Token = z.discriminatedUnion("m", [
  z.object({ m: z.literal("c"), f: Fp, c: z.string().min(1).max(512), b: z.string().regex(/^\d{1,20}$/) }),
  z.object({ m: z.literal("o"), f: Fp, o: z.number().int().min(0).max(1_000_000_000) }),
]);

/** A short, stable digest of everything a token is only valid for. */
export const fingerprint = (...parts: readonly string[]) => createHash("sha256").update(parts.join("\u0000")).digest("base64url").slice(0, 12);

export function encodeToken(fp: string, at: Position): string {
  const t = at.mode === "cursor" ? { m: "c", f: fp, c: at.cursor, b: String(at.block) } : { m: "o", f: fp, o: at.offset };
  return Buffer.from(JSON.stringify(t)).toString("base64url");
}

/** The position a token points at, or null when it is malformed or was made for another request. */
export function decodeToken(token: string, fp: string): Position | null {
  try {
    const t = Token.parse(JSON.parse(Buffer.from(token, "base64url").toString("utf8")));
    if (t.f !== fp) return null;
    return t.m === "c" ? { mode: "cursor", cursor: t.c, block: BigInt(t.b) } : { mode: "offset", offset: t.o };
  } catch {
    return null;
  }
}

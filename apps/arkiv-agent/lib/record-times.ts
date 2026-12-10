import { ago, BLOCK_SECONDS, duration } from "./format";

/** `expiresAt` at or past 2^63 blocks is "never" in practice: Sorbet's seeded records use max u64. */
const NEVER = 2n ** 63n;

/** When a live record was created: "At genesis" for block 0 (seeded, design/11 Ask), else an age. */
export function createdText(block: string | null, head: number | null): string {
  if (block === null || !head) return "—";
  if (BigInt(block) === 0n) return "At genesis";
  return ago(Math.max(0, (head - Number(block)) * BLOCK_SECONDS));
}

/** When a live record expires: "Never" for the never-expiring seeded set, else "in 3 h". */
export function expiresText(block: string | null, head: number | null): string {
  if (block === null || !head) return "—";
  if (BigInt(block) >= NEVER) return "Never";
  return `in ${duration(Math.max(0, Number(block) - head)).replace("~", "")}`;
}

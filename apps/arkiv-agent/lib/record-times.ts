import { ago, BLOCK_SECONDS, duration, formatCount } from "./format";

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

/** Last-write copy for a dataset whose records were all seeded at genesis (design/11; Ask says "At genesis"). */
export const SEEDED_AT_GENESIS = "Seeded at genesis";

/** A dataset with only genesis-seeded records: no write after block 0, so no age, Quiet badge or activity (QA C5, D4). */
export const isSeededOnly = (d: { seeded?: unknown; lastWriteBlock: number }) => Boolean(d.seeded) && d.lastWriteBlock === 0;

/** The Activity sentence: writes per hour, or why there is nothing to chart (seeded records have no write events). */
export function activityText(total: number, range: 24 | 168, seededOnly = false): { line: string; note: string | null } {
  if (seededOnly && !total) return { line: "Records seeded at genesis have no write events, so there is no activity to chart.", note: null };
  const span = range === 24 ? "24 hours" : "7 days";
  const note = "ArkivAgent decodes 7 days of history, so longer ranges are not shown.";
  return total
    ? { line: `About ${formatCount(Math.round(total / range))} writes per hour over the last ${span} (${formatCount(total)} in all).`, note }
    : { line: `No writes in the last ${span}.`, note };
}

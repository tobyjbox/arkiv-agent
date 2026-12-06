import type { FeedResponse } from "@arkiv-agent/db";
import { formatCount } from "./format";

type Change = FeedResponse["changes"][number];

const LABELS: [Change["kind"], string][] = [
  ["created", "created"], ["patched", "patched"], ["extended", "extended"], ["transferred", "transferred"],
  ["deleted", "deleted"], ["expired", "expired"], ["decoded", "decoded"],
];

/**
 * The last feed update in words, for the sync indicator's tooltip (T15): per-kind counts, late decodes
 * labelled as such (records last written over an hour ago), and a catch-up summary. Empty when nothing changed.
 */
export function describeChanges(changes: readonly Change[]): string {
  const count = (kind: Change["kind"]) => changes.filter((c) => c.kind === kind).length;
  const parts = LABELS.map(([kind, label]) => [count(kind), label] as const).filter(([n]) => n > 0).map(([n, label]) => `${formatCount(n)} ${label}`);
  const late = count("decoded-late") + changes.filter((c) => c.kind === "decoded-late-batch").reduce((n, c) => n + (c.count ?? 0), 0);
  if (late) parts.push(`${formatCount(late)} decoded late (last written over an hour ago)`);
  for (const c of changes) if (c.kind === "caught-up") parts.push(catchUpText(c));
  return parts.length ? `Last update: ${parts.join(" · ")}` : "";
}

/** `caught up blocks 1,000 to 5,000 (3,210 changes, not listed one by one)` */
export function catchUpText(c: Change): string {
  const span = c.fromBlock && c.toBlock ? ` blocks ${formatCount(Number(c.fromBlock))} to ${formatCount(Number(c.toBlock))}` : "";
  return `caught up${span} (${formatCount(c.count ?? 0)} change${c.count === 1 ? "" : "s"}, not listed one by one)`;
}

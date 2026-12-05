// "Previously shown as" (design/10 "When a real label appears later", T37): a small ledger of the
// inferred name each wallet is shown with, so when a real label replaces it the project pane and the
// catalogue detail can say so for 7 days. The indexer keeps it in the Aggregate table (key
// LEDGER_KEY), writing only when it changes; a fresh index starts empty, so a rebuild invents nothing.
import { readAggregate, type Sqlite } from "@arkiv-agent/db";
import { DISPLAY_MIN } from "./infer-name.ts";
import type { Dataset, PreviousInferred } from "./types.ts";

export const LEDGER_KEY = "previous-names";
export const PREVIOUS_MS = 7 * 86_400_000;

/**
 * Wallet (lowercase) to the inferred name it is shown with. `label` and `labelledAt` are set once, at
 * the first update that finds the wallet writing under a real label instead.
 */
export type NameLedger = Record<string, { name: string; label?: string; labelledAt?: number }>;

/** The stored ledger; empty on an index that has none yet. */
export const readLedger = (db?: Sqlite): NameLedger => readAggregate<NameLedger>(LEDGER_KEY, db)?.value ?? {};

type LedgerDataset = Pick<Dataset, "id" | "project">;
type Owner = { owner: string };

/** The label each wallet writes most under, for the wallets asked about only (the scan is skipped when none). */
function labelsOf(wallets: ReadonlySet<string>, datasets: readonly LedgerDataset[], membersById: ReadonlyMap<string, readonly Owner[]>): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  if (wallets.size) for (const d of datasets) {
    if (d.project.method !== "label") continue;
    for (const m of membersById.get(d.id) ?? []) {
      const w = m.owner.toLowerCase();
      if (!wallets.has(w)) continue;
      const c = counts.get(w) ?? counts.set(w, new Map()).get(w)!;
      c.set(d.project.label, (c.get(d.project.label) ?? 0) + 1);
    }
  }
  return new Map([...counts].map(([w, c]) => [w, [...c].sort((a, b) => b[1] - a[1])[0]![0]]));
}

/**
 * The next ledger from the current catalogue, or null when nothing changed (so nothing is written).
 * - A wallet shown with an inferred name records it (and a name change replaces it; no history).
 * - A recorded wallet that now writes under a real label gets that label and the time, once.
 * - A recorded wallet that is neither named nor labelled any more (its records expired) is dropped, and
 *   a labelled entry is dropped after 7 days.
 */
export function nextLedger(prev: NameLedger, datasets: readonly LedgerDataset[], membersById: ReadonlyMap<string, readonly Owner[]>, nowMs: number): NameLedger | null {
  const named = new Map<string, string>();
  const creators = new Set<string>();
  for (const d of datasets) {
    if (d.project.method !== "creator") continue;
    const w = d.project.label.toLowerCase();
    creators.add(w);
    const i = d.project.inferred;
    if (i && i.confidence >= DISPLAY_MIN) named.set(w, i.name);
  }
  const next: NameLedger = {};
  let isChanged = false;
  for (const [w, name] of named) {
    const was = prev[w];
    next[w] = was && was.name === name && !was.labelledAt ? was : { name };
    if (next[w] !== was) isChanged = true;
  }
  const pending = new Set(Object.keys(prev).filter((w) => !named.has(w) && !creators.has(w) && !prev[w]!.labelledAt));
  const labels = labelsOf(pending, datasets, membersById);
  for (const [w, e] of Object.entries(prev)) {
    if (named.has(w)) continue;
    if (e.labelledAt) {
      if (nowMs - e.labelledAt < PREVIOUS_MS) next[w] = e; else isChanged = true;
      continue;
    }
    // Still creator-grouped but now below the threshold: keep the last displayed name, no transition.
    if (creators.has(w)) { next[w] = e; continue; }
    const label = labels.get(w);
    if (label) next[w] = { name: e.name, label, labelledAt: nowMs };
    isChanged = true;
  }
  return isChanged ? next : null;
}

/** The most recent inferred name a real label replaced within 7 days, for that label's project. */
export function previousForLabel(ledger: NameLedger, label: string, nowMs: number): PreviousInferred | null {
  let best: PreviousInferred | null = null;
  for (const e of Object.values(ledger)) {
    if (e.label !== label || !e.labelledAt) continue;
    const until = e.labelledAt + PREVIOUS_MS;
    if (until > nowMs && (!best || until > best.until)) best = { name: e.name, until };
  }
  return best;
}

/** Sets `project.previousInferred` on labelled datasets whose label replaced an inferred name lately. */
export function withPreviousNames<D extends LedgerDataset>(datasets: D[], ledger: NameLedger, nowMs: number): D[] {
  if (!Object.values(ledger).some((e) => e.labelledAt)) return datasets;
  for (const d of datasets) {
    // An unreadable label shown with its own inferred name (A34) replaced nothing on screen.
    if (d.project.method !== "label" || (d.project.inferred?.confidence ?? 0) >= DISPLAY_MIN) continue;
    const previous = previousForLabel(ledger, d.project.label, nowMs);
    if (previous) d.project = { ...d.project, previousInferred: previous };
  }
  return datasets;
}

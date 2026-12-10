// Sorbet-style networks in summary form (design/11): most records were seeded at genesis, with no
// events, so pages say what they show. Keyed on the `genesisSeeded` flag, never on a network's name.
// Counts come only from the seeded summary (T06) and the events index (`SeedView`); with no summary,
// copy names no seeded count.
import { compact, formatCount } from "./format";
import { NETWORK_IDS, NETWORKS, type NetworkId } from "./network";

/**
 * What the client gets about a summary network's two kinds of data (design/11 §5): the seeded
 * summary's state, and the written records the events index holds (null when it isn't built).
 * Every count here is exact; sampled figures carry their own tag (`Figure`).
 */
export type SeedView =
  | { state: "missing"; written: number | null }
  | { state: "importing"; written: number | null; done: number; total: number; asOfBlock: number }
  | { state: "built"; written: number | null; seeded: number; asOfBlock: number };

/** Summary progress, rounded down (design/07: never round up to 100%). */
export const seedPercent = (v: { done: number; total: number }) => (v.total > 0 ? Math.min(100, Math.floor((v.done / v.total) * 100)) : 0);

/** Whether a network's pages are in summary form (design/11 §1: the "summary" tag). */
export const isSummary = (id: NetworkId) => NETWORKS[id].genesisSeeded;

/** "Rabdi, Tiramisu and Sorbet", in menu order (footer, unknown-network notice). */
export function networkList(ids: readonly NetworkId[] = NETWORK_IDS): string {
  const names = ids.map((id) => NETWORKS[id].name);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * The picker's second line on a summary network (design/11 §1). A live events index says how far the
 * seeded summary is ("summary not built", "summary loading · 42%"); once built, the line is the
 * index's own. Any other state (not built, loading, an error) is the events index's and stays.
 */
export function summaryPickerStatus(line: string, seed: SeedView | null = null): string {
  if (!line.startsWith("Live ·")) return line;
  if (seed?.state === "built") return line;
  return seed?.state === "importing" ? `Live · summary loading · ${seedPercent(seed)}%` : "Live · summary not built";
}

/** The sync indicator's loading slot during a summary import (design/11 §5), shaped like `historySyncText`. */
export function summarySyncText(percent: number) {
  const long = `Summary loading · ${percent}%`;
  return { long, short: `Summary ${percent}%`, pace: long, full: long };
}

export type StripCopy = { tone: "info" | "warn"; title: string; body: string; short: string };

/** design/11 §5 "Summary missing, events present", without counts: the source strip, warn tint. */
/** Builds the seed summary into `data/seed/sorbet` (T06; about 3 hours, resumable: run it again to carry on). */
export const SEED_COMMAND = "pnpm seed:sorbet";

export const SEEDED_MISSING = {
  tone: "warn",
  title: "Seeded data isn't loaded yet.",
  body: `Only records written since genesis are shown. Records seeded at genesis appear once the summary import has run (${SEED_COMMAND}).`,
  short: "Seeded data isn't loaded yet · written records only",
} as const satisfies StripCopy;

/** The source strip (design/11 §2 and §5) for each summary state, with real counts only. */
export function stripCopy(seed: SeedView | null): StripCopy {
  if (!seed) return SEEDED_MISSING;
  const written = seed.written === null ? null : compact(seed.written);
  if (seed.state === "built") {
    const seeded = compact(seed.seeded);
    return {
      tone: "info",
      title: "Summary view.",
      body: `${seeded} records seeded at genesis are shown as counts, field stats and a sample.${written === null ? "" : ` ${written} records written since are shown in full.`} As of block ${formatCount(seed.asOfBlock)}.`,
      short: `Summary view · ${seeded} seeded${written === null ? "" : `, ${written} written`}`,
    };
  }
  if (seed.state === "importing") {
    return {
      tone: "warn",
      title: `Seeded data is loading: ${compact(seed.done)} of ${compact(seed.total)} records summarised.`,
      body: "Counts and samples will change until it finishes.",
      short: `Seeded data loading · ${seedPercent(seed)}%`,
    };
  }
  if (written === null) return SEEDED_MISSING;
  return { ...SEEDED_MISSING, body: `Only the ${written} written records are shown. Records seeded at genesis appear once the summary import has run (${SEED_COMMAND}).` };
}

/** "How this works" (design/11 §2): the two kinds of data in three lines, plus where contract source comes from. */
export const HOW_THIS_WORKS = [
  "Seeded at genesis: placed in the chain's first block, with no transactions or events and no expiry. Stored here as a summary: counts, field stats and a sample of records.",
  "Written since: records sent in transactions, like on the other networks. Stored here in full.",
  "Figures marked ~ come from a sample; the rest are exact.",
  "Contract source isn't stored locally. ArkivAgent reads it from the chain when you open a record.",
] as const;

/** The Seeded tag's tooltip (design/11 §2). */
export const SEEDED_TAG_TITLE = "Placed in the chain's first block. No transaction, never expires.";

/** Insights on a summary network (design/11 Insights): one caption under the tile row, and the band's genesis marker. */
export function insightsSeededCaption(seed: SeedView | null): string {
  return seed?.state === "built"
    ? `Written records only. ${compact(seed.seeded)} seeded at genesis aren't counted as creates.`
    : "Written records only. Records seeded at genesis aren't counted as creates.";
}
export const genesisMarker = (seed: SeedView | null) => (seed?.state === "built" ? `Genesis · ${compact(seed.seeded)} records seeded` : "Genesis · records seeded");

/** Financials on a summary network (design/11 Financials): inline note at the top of observed spend. */
export function financialsSeededNote(name: string, seed: SeedView | null) {
  const what = seed?.state === "built" ? `${name}'s ${compact(seed.seeded)} seeded records` : `${name}'s seeded records`;
  return { title: "No fees on seeded data.", body: `${what} were placed at genesis without transactions, so they cost nothing and aren't in these charts.` };
}

/** The catalogue's empty state on a summary network: written datasets only, never "nothing on Arkiv". */
export const SEEDED_EMPTY_CATALOGUE = "No written datasets to show. Records seeded at genesis appear once the summary import has run.";

/** Ask's slow-run line on a summary network (design/11 Ask), from 3 s. Total only from a built summary. */
export const stillSearching = (name: string, total: number | null = null) =>
  total === null ? `Still searching all of ${name}'s records…` : `Still searching ${name}'s ${compact(total)} records…`;

/** Records on the node when the seeded summary knows it: seeded plus written, both exact. */
export const nodeRecords = (seed: SeedView | null) => (seed?.state === "built" && seed.written !== null ? seed.seeded + seed.written : null);

/** design/11 Ask, gateway timeout (F22): what to change before retrying. */
export const gatewayTimeoutHint = (id: NetworkId, total: number | null = null) =>
  isSummary(id)
    ? `It searches ${total === null ? "every record on the node" : `${compact(total)} records`}. Add a filter on an indexed number, such as chainid or blocknumber, and try again.`
    : "Add a filter on an indexed attribute and try again.";

/** The 504 state's second action on an "as of" question (design/11 Ask, F22). */
export const LATEST_BLOCK_ACTION = "Ask about the latest block instead";

/**
 * A figure from the seeded summary (T05 profile shape): exact, or from a sample of `sample` records
 * (design/11 §2 "Exact and sampled figures"). Never guessed: the data says which it is.
 */
export type Figure<T> = { value: T; exact: true } | { value: T; exact: false; sample: number };

/** "~" before a sampled value, plus the caption that names the sample; exact values stay plain. */
export function figureText(f: Figure<number>, format: (n: number) => string = formatCount): { text: string; caption: string | null } {
  return f.exact ? { text: format(f.value), caption: null } : { text: `~${format(f.value)}`, caption: `From ${formatCount(f.sample)} sampled records` };
}

/** design/11 §2: a figure seeded data can't have is an em dash with the reason, never 0. */
export const NOT_ON_SEEDED = { text: "—", reason: "Seeded records have no write history" } as const;

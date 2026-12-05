// Project Name Inferred (T29 rules, T32): a display name for a creator-grouped project, guessed from
// what it writes. Ordered signals, first usable wins; below DISPLAY_MIN it is a hint, never a heading.
// The wallet stays the project's identity: label, labelAttr, queries and URLs never carry this name.
import type { Dataset, InferredName } from "./types.ts";

type NameInput = Pick<Dataset, "name" | "nameSource" | "schema">;
export type NameRefusal = { reason: string };

/** Shown as a name at or above this; below it the UI shows the wallet (design/10). */
export const DISPLAY_MIN = 0.5;

/** Known projects' own spelling, by inferred token (hub names, T22/T23). */
const SPELLING: Record<string, string> = {
  axis: "AXIS", anypercent: "Any%", autonex: "AutoNex", askonly: "AskOnly", blackbox: "BlackBox",
  bid3: "Bid3", gpupool: "GPU Pool", lookout: "Lookout-Arkiv!", stryde: "Stryde", mergit: "Mergit", graphpay: "GraphPay",
};

const VERSION = /^v?\d+(\.\d+)*$/i;
/** Heads that say what a record is, not whose: never a name on their own (T29 sample). */
const GENERIC = new Set(["ag", "app", "data", "test", "demo", "record", "records", "event", "events", "log", "logs", "item", "items", "entry", "entity", "schema", "type", "kind", "user", "users", "message", "msg", "post", "note", "notes", "file", "files", "doc", "docs", "task", "tasks", "job", "jobs", "rpc", "api", "db", "store", "cache", "config", "state", "meta", "session", "agent", "agents", "probe", "health", "receipt", "receipts", "payment", "payments", "order", "orders", "profile", "profiles", "the", "my", "arkiv", "rabdi", "tiramisu", "golem", "web3", "dapp", "mvp", "hackathon", "branch", "repo", "decision", "revision", "milestone", "community", "batch", "proj", "project", "attrs", "idx", "index", "follow", "club", "season"]);
/** Trailing words that say what stage a build is at, not what it is called. */
const STAGE = new Set(["poc", "demo", "test", "testnet", "app", "mvp", "dev", "beta", "alpha", "prototype", "proto"]);
/** Event names (the hackathon, not the project). */
const EVENT = /(ethglobal|hackathon|devcon|devconnect|mumbai|bangkok|\b20\d\d\b|\d{2}$)/i;
const HEXISH = /^(0x)?[0-9a-f]{12,}$/i;

/**
 * Is a real label something a person can read as a name (A34)? Not when it is an address or id:
 * `0x` and 6+ hex digits, 12+ bare hex digits, a UUID, or one 20+ character run of letters and digits
 * with 3+ digits (hashes, base58/64 ids). Words with separators ("lookout-arkiv", "arkiv-graph-social-v3")
 * and short names ("axis") always read as names.
 */
const UUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
export function isReadableLabel(label: string): boolean {
  const t = label.trim();
  if (/^0x[0-9a-f]{6,}$/i.test(t) || HEXISH.test(t) || UUID.test(t)) return false;
  if (t.length >= 20 && /^[a-z0-9]+$/i.test(t) && (t.match(/\d/g)?.length ?? 0) >= 3) return false;
  return true;
}

const usable = (t: string) => t.length >= 3 && !GENERIC.has(t) && !HEXISH.test(t) && !/^\d+$/.test(t) && !EVENT.test(t);

/** "blind-report" → "Blind Report", "dutube-poc" → "Dutube", "axis" → "AXIS" (known spelling). */
export function displayName(token: string): string {
  const known = SPELLING[token];
  if (known) return known;
  const words = token.split(/[-_]+/).filter(Boolean);
  while (words.length > 1 && (STAGE.has(words.at(-1)!) || VERSION.test(words.at(-1)!))) words.pop();
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

/** The owner-chosen head of a dataset name: before the first "." (versions dropped), else before "_" or "-". */
function head(name: string): { token: string; isDot: boolean } | null {
  const dot = name.split(".").filter((t) => !VERSION.test(t));
  if (dot.length > 1) return { token: dot[0]!.toLowerCase(), isDot: true };
  const parts = name.split(/[-_]/);
  return parts.length > 1 ? { token: parts[0]!.toLowerCase(), isDot: false } : null;
}

const exampleValues = (datasets: readonly NameInput[], field: RegExp) =>
  datasets.flatMap((d) => d.schema.filter((f) => f.type === "str" && field.test(f.name)).flatMap((f) => f.examples));

const named = (token: string, from: InferredName["from"], confidence: number, examples: string[], agree: number, of: number): Omit<InferredName, "sharedWith"> =>
  ({ name: displayName(token), token, from, confidence, examples: [...new Set(examples)].slice(0, 3), agree, of });

/** One project's name from its datasets, or why there is none (keep the wallet). */
export function inferProjectName(datasets: readonly NameInput[]): Omit<InferredName, "sharedWith"> | NameRefusal {
  // 1. Dataset-name prefix (names from a kind/type value only: attribute-named datasets carry no chosen name).
  const heads = datasets.filter((d) => d.nameSource === "discriminator").map((d) => ({ d, h: head(d.name) })).filter((x) => x.h !== null);
  const counts = new Map<string, number>();
  for (const { h } of heads) counts.set(h!.token, (counts.get(h!.token) ?? 0) + 1);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const [top, n] = ranked.find(([t]) => usable(t)) ?? ranked[0] ?? [null, 0];
  if (top && usable(top)) {
    const isDot = heads.find((x) => x.h!.token === top)!.h!.isDot;
    const of = datasets.length;
    // A "_"/"-" head from one dataset is a guess unless it is the project's only dataset (T29: idx_, season_).
    if (isDot || n >= 2 || of === 1) {
      const confidence = n >= 2 && n === of ? 0.85 : n >= 2 && n / of >= 0.6 ? 0.7 : isDot ? 0.6 : 0.4;
      return named(top, "dataset-prefix", confidence, heads.filter((x) => x.h!.token === top).map((x) => x.d.name), n, of);
    }
  }
  // 2. One ENS parent shared by 2+ values (bkc-01.prananet.eth → prananet).
  const ens = exampleValues(datasets, /ens/i).filter((v) => /\.eth$/i.test(v));
  const parents = ens.map((v) => v.toLowerCase().split(".").at(-2) ?? "");
  const [parent] = parents;
  if (parent && parents.length >= 2 && parents.every((p) => p === parent) && usable(parent)) return named(parent, "ens", 0.5, ens, parents.length, parents.length);
  // 3. One app id value (intrnet-arkive-v1 → intrnet).
  const app = exampleValues(datasets, /^(app_?id|app_?name|namespace|ns)$/i);
  const [appId] = app;
  if (appId && app.every((v) => v === appId)) {
    const t = appId.toLowerCase().split(/[-_.:]/).find(usable);
    if (t) return named(t, "app-attr", 0.5, app, app.length, app.length);
  }
  if (!heads.length) return { reason: "datasets are named by their attributes only" };
  return { reason: top && !usable(top) ? `prefix ${top} is generic or names an event` : "no shared prefix" };
}

/**
 * Sets `project.inferred` on every creator-grouped dataset, once per wallet, and on every dataset whose
 * real label isn't readable (A34: `0x…`, UUIDs, hashes), once per label, with `rawLabel` kept for the
 * evidence. `sharedWith`: how many other projects got the same name (never merged, design/10 Collisions).
 * Readable labels are untouched.
 */
export function withInferredNames(datasets: Dataset[]): Dataset[] {
  const isNameless = (d: Dataset) => d.project.method === "creator" || (d.project.method === "label" && !isReadableLabel(d.project.label));
  const byProject = Map.groupBy(datasets.filter(isNameless), (d) => `${d.project.method}:${d.project.label}`);
  const found = new Map<string, Omit<InferredName, "sharedWith">>();
  for (const [key, ds] of byProject) {
    const r = inferProjectName(ds);
    if ("name" in r) found.set(key, ds[0]!.project.method === "label" ? { ...r, rawLabel: ds[0]!.project.label } : r);
  }
  const byToken = Map.groupBy(found.keys(), (k) => found.get(k)!.token);
  for (const [key, r] of found) {
    const inferred: InferredName = { ...r, sharedWith: byToken.get(r.token)!.length - 1 };
    for (const d of byProject.get(key)!) d.project = { ...d.project, inferred };
  }
  return datasets;
}

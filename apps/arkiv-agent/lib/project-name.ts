// Project Name Inferred in the app (design/10): one place decides how a project is named, so every screen
// marks a guess the same way. Identity (URLs, filters, `key`) is always `Attribution.label`: the real label
// or the wallet, never the inferred name.
import type { Attribution, InferredName } from "@arkiv-agent/catalogue";
import { DISPLAY_MIN, isReadableLabel } from "@arkiv-agent/catalogue/infer-name";
import { middle } from "./format";

export type ProjectName =
  | { kind: "label"; key: string; text: string }
  | { kind: "wallet"; key: string; text: string }
  /** `suffix`: a short wallet when the name collides with a real label or another wallet's name. */
  | { kind: "inferred"; key: string; text: string; suffix: string | null; evidence: InferredName };

/** What naming needs of a project: the catalogue's `Attribution`, or a stored aggregate row (`storedName`). */
type Named = Pick<Attribution, "label" | "method"> & { inferred?: InferredName | undefined };

/** Real labels on the network, lowercased: an inferred name equal to one gets a wallet suffix. */
export const labelSet = (projects: Iterable<Named>): Set<string> =>
  new Set([...projects].filter((p) => p.method === "label").map((p) => p.label.toLowerCase()));

export function projectName(p: Named, labels: ReadonlySet<string> = new Set()): ProjectName {
  const i = p.inferred;
  // A real label wins unless it isn't readable (A34) and a name was found at or above the threshold; the
  // label stays the key and shows in the evidence. A readable label is never replaced, whatever is stored.
  if (p.method === "label" && (!i || i.confidence < DISPLAY_MIN || isReadableLabel(p.label))) return { kind: "label", key: p.label, text: p.label };
  // Below the threshold, or not inferred yet: the wallet, never a weak guess or a placeholder.
  if (!i || i.confidence < DISPLAY_MIN) return { kind: "wallet", key: p.label, text: middle(p.label) };
  const isClash = i.sharedWith > 0 || labels.has(i.name.toLowerCase()) || labels.has(i.token);
  return { kind: "inferred", key: p.label, text: i.name, suffix: isClash ? `${p.label.slice(0, 6)}…` : null, evidence: i };
}

/** A project from a stored aggregate (Insights, Financials): its key, whether that is a label, its inferred name. */
export const storedName = (p: { project: string; isLabel: boolean; inferred?: InferredName | undefined }, labels?: ReadonlySet<string>): ProjectName =>
  projectName({ label: p.project, method: p.isLabel ? "label" : "creator", inferred: p.inferred }, labels);

/** Real labels from project keys that aren't wallets (stored aggregates key wallet projects by wallet). */
export const labelsFromKeys = (keys: Iterable<string>): Set<string> =>
  new Set([...keys].filter((k) => !/^0x[0-9a-f]{40}$/i.test(k)).map((k) => k.toLowerCase()));

/** A stored row's name when it is an inferred one shown as such (at or above the threshold), else null. */
export const inferredOnly = (p: Parameters<typeof storedName>[0], labels?: ReadonlySet<string>) => {
  const n = storedName(p, labels);
  return n.kind === "inferred" ? n : null;
};

/** Where only text can go: `≈ Lookout (inferred)`; `isShort` drops the word (chips, map labels). */
export function plainName(n: ProjectName, isShort = false): string {
  if (n.kind !== "inferred") return n.text;
  const s = `≈ ${n.text}${n.suffix ? ` · ${n.suffix}` : ""}`;
  return isShort ? s : `${s} (inferred)`;
}

/** A–Z by display name, the ≈ ignored, so inferred names sit among labels; wallets after every name. */
export const compareNames = (a: ProjectName, b: ProjectName): number =>
  Number(a.kind === "wallet") - Number(b.kind === "wallet") || a.text.localeCompare(b.text, undefined, { sensitivity: "base" }) || a.key.localeCompare(b.key);

/** The query as a name search sees it: trimmed, lowercased, a leading ≈ dropped. */
export const nameQuery = (q: string) => q.trim().replace(/^≈\s*/, "").toLowerCase();

/**
 * design/10 Search ranking, lower is better: 0 exact label, 1 exact inferred name, 2 prefix, 3 substring,
 * 4 wallet; null when nothing matches. Inferred names match on their text and their token ("anypercent"
 * finds "Any%"); never on the word "inferred".
 */
export function nameRank(n: ProjectName, query: string): number | null {
  const q = nameQuery(query);
  if (!q) return null;
  const names = n.kind === "label" ? [n.text] : n.kind === "inferred" ? [n.text, n.evidence.token] : [];
  const lower = names.map((s) => s.toLowerCase());
  if (lower.includes(q)) return n.kind === "label" ? 0 : 1;
  if (lower.some((s) => s.startsWith(q))) return 2;
  if (lower.some((s) => s.includes(q))) return 3;
  return n.key.toLowerCase().includes(q) ? 4 : null;
}

const SIGNAL: Record<InferredName["from"], string> = { "dataset-prefix": "dataset names", ens: "ENS names", "app-attr": "app ids" };

/** "from dataset names", for captions and the attribution line. */
export const signalOf = (i: InferredName) => SIGNAL[i.from];

/** "high · 85%": a word with the percentage, as the attribution caption does. */
export const confidenceOf = (i: InferredName) => `${i.confidence >= 0.7 ? "high" : "medium"} · ${Math.round(i.confidence * 100)}%`;

/** "(3 of 3 share "lookout")" for prefixes; "(2 values agree)" for the other signals. */
export const agreementOf = (i: InferredName) =>
  i.from === "dataset-prefix" ? `${i.agree} of ${i.of} share “${i.token}”` : `${i.agree} value${i.agree === 1 ? "" : "s"} agree`;

export const INFERRED_NOTE = "Inferred names can change as the project writes more data. Links use the wallet, so they keep working.";

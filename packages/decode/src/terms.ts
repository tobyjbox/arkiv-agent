// Stage-2 tokeniser for classification evidence (classification-enhance S2, ASSESSMENT §4.4). The baseline
// keeps `words()` in purpose.ts unchanged. Everything this emits is a safe structural term: [a-z]{2,24},
// so no numbers, addresses, hashes or free text can reach stored or displayed evidence (§4.9).

/** Joined spellings recognised as one term; their parts are emitted too. */
const COMPOUNDS: ReadonlyMap<string, readonly string[]> = new Map([
  ["quotecheck", ["quote", "check"]],
  ["stoploss", ["stop", "loss"]],
  ["takeprofit", ["take", "profit"]],
  ["orderbook", ["order", "book"]],
  ["pnl", ["profit", "loss"]],
]);

/** Spellings of one abbreviation, to one term. */
const ABBREVIATIONS: ReadonlyMap<string, string> = new Map([["bp", "bps"], ["bip", "bps"], ["bips", "bps"], ["quantity", "qty"]]);

/** Words that are never singularised (already singular, or abbreviations ending in s). */
const KEEP_S = new Set(["bps", "status", "basis", "news", "series", "species", "always", "plus", "bonus", "gas", "alias", "canvas", "analysis", "axis", "chaos", "minus", "previous", "various", "sales"]);

/** Structural words that say nothing about purpose. */
export const STOP = new Set([
  "arkiv", "schema", "kind", "type", "content", "version", "id", "ids", "key", "keys", "value", "values", "data", "the", "of", "and", "or", "at", "by", "to", "in", "on", "for", "is", "it",
  "per", "ms", "ts", "sec", "secs", "created", "updated", "application", "json", "text", "plain", "utf", "null", "true", "false", "none", "na", "tx", "hash", "ref", "uri", "url", "no", "yes",
]);

const MIN = 2;
const MAX = 24;

/** `entries` → entry, `batches` → batch, `orders` → order; short words and KEEP_S stay. */
export function singular(w: string): string {
  if (w.length < 4 || KEEP_S.has(w) || !w.endsWith("s") || w.endsWith("ss") || w.endsWith("us") || w.endsWith("is")) return w;
  if (w.endsWith("es") && KEEP_S.has(w.slice(0, -2))) return w.slice(0, -2);
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (/(?:ch|sh|x|ss|zz)es$/.test(w)) return w.slice(0, -2);
  return w.slice(0, -1);
}

/** Raw lowercase pieces: camelCase, ACRONYMWords, snake, kebab, dots and digits all split. */
function pieces(text: string): string[] {
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/**
 * Security T06 S6-M1: a name, key or value that looks like an identifier or contact is dropped whole, before
 * splitting, so it can't pass the allow-list as letter fragments: a 0x address or hash, any hex run of 8+,
 * an email or handle (`@`), or a 16+ character token mixing letters and digits (CIDs, bech32, base58).
 */
export const isIdentifierLike = (text: string) =>
  /0x[0-9a-f]{4,}/i.test(text) || /[0-9a-f]{8,}/i.test(text) || text.includes("@") || text.split(/[^A-Za-z0-9]+/).some((t) => t.length >= 16 && /[A-Za-z]/.test(t) && /[0-9]/.test(t));

const isSafe = (w: string) => w.length >= MIN && w.length <= MAX && /^[a-z]+$/.test(w) && !(w.length >= 8 && /^[a-f]+$/.test(w));

/**
 * Terms of one name, key or categorical value, in order of appearance, deduplicated: singular forms,
 * abbreviations normalised, compounds kept whole with their parts (`stopLoss` → stop, loss, stoploss).
 */
export function terms(text: string): string[] {
  if (isIdentifierLike(text)) return [];
  const raw = pieces(text).map((w) => ABBREVIATIONS.get(w) ?? singular(w));
  const out: string[] = [];
  const add = (w: string) => {
    if (isSafe(w) && !STOP.has(w) && !out.includes(w)) out.push(w);
  };
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i]!;
    const parts = COMPOUNDS.get(w);
    add(w);
    if (parts) for (const p of parts) add(p);
    const next = raw[i + 1];
    if (next !== undefined && COMPOUNDS.has(`${w}${next}`)) add(`${w}${next}`);
  }
  return out;
}

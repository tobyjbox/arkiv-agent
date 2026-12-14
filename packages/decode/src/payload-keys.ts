// Structural keys from a payload preview (classification-enhance S2, ASSESSMENT §4.5). Previews are the
// indexer's first 256 bytes, so most JSON is cut short: this scans the text instead of parsing it, and
// takes only what is complete before the cut. A key counts once its closing quote and its colon are both
// there; a string cut by the end of the preview counts as nothing. Values are kept only as `values`: a
// complete string value with its key (S3b option c; evidence.ts keeps known vocabulary words of them),
// and the string items of a `columns` or `headers` array. Nothing is evaluated or followed: the text is data.

export const MAX_DEPTH = 3;
export const MAX_KEYS = 64;
export const MAX_COLUMNS = 32;
export const MAX_VALUES = 64;
/** Security T06 S6-L1: previews are 256 bytes; longer input is refused rather than scanned. */
export const MAX_INPUT = 4_096;
export const COLUMN_KEYS = new Set(["columns", "headers", "header", "fields"]);

export type PayloadKeys = { keys: string[]; columns: string[]; values: { key: string; value: string }[] };

/** A preview worth scanning: JSON-looking text. Hex previews (binary or sealed payloads) and plain text are skipped. */
export const isScannable = (preview: string | null): preview is string => preview !== null && /^\s*[[{]/.test(preview);

/**
 * Object keys up to depth 3 (the top-level object is depth 1) and column names, in order of first
 * appearance, deduplicated, at most 64 keys and 32 columns. Malformed or truncated input gives what was
 * complete before the damage, never more.
 */
export function payloadKeys(preview: string): PayloadKeys {
  const keys: string[] = [];
  const columns: string[] = [];
  const values: PayloadKeys["values"] = [];
  if (preview.length > MAX_INPUT) return { keys, columns, values };
  /** Open containers: "{" or "[", with whether a "[" is a column list. */
  const stack: { c: "{" | "["; isColumns: boolean }[] = [];
  let pendingColumnKey = false;
  /** The key whose value comes next, when it sits in an object within MAX_DEPTH. */
  let valueKey: string | null = null;
  let i = 0;
  const n = preview.length;
  /** Open objects, kept as a counter on push and pop (S6-L1: recounting the stack per key was O(n x depth)). */
  let objectDepth = 0;

  /** Reads a complete string starting at the quote at `i`; null when the preview ends inside it. */
  const readString = (): string | null => {
    let out = "";
    for (let j = i + 1; j < n; j++) {
      const ch = preview[j]!;
      if (ch === "\\") {
        if (j + 1 >= n) return null;
        out += preview[j + 1];
        j++;
        continue;
      }
      if (ch === '"') {
        i = j + 1;
        return out;
      }
      out += ch;
    }
    return null;
  };

  while (i < n) {
    const ch = preview[i]!;
    if (ch === "{" || ch === "[") {
      stack.push({ c: ch, isColumns: ch === "[" && pendingColumnKey });
      if (ch === "{") objectDepth++;
      pendingColumnKey = false;
      valueKey = null;
      i++;
    } else if (ch === "}" || ch === "]") {
      // A closer that doesn't match is malformed input: stop rather than guess the structure.
      const top = stack.pop();
      if (!top || (top.c === "{") !== (ch === "}")) break;
      if (top.c === "{") objectDepth--;
      i++;
    } else if (ch === '"') {
      const s = readString();
      if (s === null) break;
      const top = stack.at(-1);
      if (top?.c === "{") {
        let j = i;
        while (j < n && /\s/.test(preview[j]!)) j++;
        if (j >= n) break;
        if (preview[j] === ":") {
          if (objectDepth <= MAX_DEPTH && keys.length < MAX_KEYS && !keys.includes(s)) keys.push(s);
          pendingColumnKey = COLUMN_KEYS.has(s.toLowerCase());
          valueKey = objectDepth <= MAX_DEPTH ? s : null;
          i = j + 1;
          continue;
        }
        // A complete string value: followed by a separator or the object's end, never cut by the preview's end.
        if (valueKey !== null && (preview[j] === "," || preview[j] === "}") && values.length < MAX_VALUES) values.push({ key: valueKey, value: s });
      } else if (top?.isColumns && columns.length < MAX_COLUMNS && !columns.includes(s)) {
        // Only a list item that is complete, i.e. followed by a separator or the list's end.
        let j = i;
        while (j < n && /\s/.test(preview[j]!)) j++;
        if (j < n && (preview[j] === "," || preview[j] === "]")) columns.push(s);
      }
      pendingColumnKey = false;
      valueKey = null;
    } else {
      if (!/[\s,:]/.test(ch)) {
        pendingColumnKey = false;
        valueKey = null;
      }
      i++;
    }
  }
  return { keys, columns, values };
}

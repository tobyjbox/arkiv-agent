// Copy for a seeded record's payload area (design/11 §4). Names the network, never the RPC URL.
import { ago } from "./format";

type Decoded =
  | { ok: true; bytes: number; decodedBytes: number; text: string | null; truncated: boolean }
  | { ok: false; bytes: number; reason: "too large" | "not gzip" | "decoded too large" };
/** What `/api/records/[key]?part=payload` answers. */
export type PayloadResult = { state: "loaded"; payload: Decoded | null } | { state: "gone" };
type View = { kind: "loading"; isSlow: boolean } | { kind: "cancelled" } | { kind: "failed" } | { kind: "done"; result: PayloadResult; at: number };

export const kb = (bytes: number) => (bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`);

/** The caption line for each state; `now` for tests. */
export function payloadCopy(view: View, name: string, now = Date.now()): string {
  if (view.kind === "loading") return view.isSlow ? `Still reading from ${name}'s node. Large records can take a while.` : `Reading contract source from ${name}…`;
  if (view.kind === "cancelled") return "Not loaded.";
  if (view.kind === "failed") return `Couldn't read this record's contract source from ${name}.`;
  const r = view.result;
  if (r.state === "gone") return `This record isn't on ${name} any more.`;
  const p = r.payload;
  if (!p) return "This record has no payload.";
  const secs = Math.max(0, Math.round((now - view.at) / 1000));
  const when = secs < 10 ? "just now" : ago(secs);
  if (!p.ok) {
    return p.reason === "not gzip" ? `The payload isn't valid gzip, so ArkivAgent can't show it as text (${kb(p.bytes)}).`
      : `The payload is too large to show here (${kb(p.bytes)}${p.reason === "decoded too large" ? " compressed" : ""}).`;
  }
  if (p.text === null) return `Binary payload · ${kb(p.bytes)}, not shown as text · read from ${name} ${when}`;
  const gzip = p.decodedBytes !== p.bytes ? " (gzip, shown decompressed)" : "";
  return `Contract source · ${kb(p.bytes)}${gzip} · read from ${name} ${when}`;
}

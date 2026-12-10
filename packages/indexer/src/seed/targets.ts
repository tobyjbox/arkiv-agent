// Looks up the keys a seed profile's references point at (T11), so `tallyProfileEdges` can place each
// target in a dataset. One query per batch of keys, owner and attributes only (no payloads).
import { type AnyArkivClient, keysQuery, type NetworkId, queryPage } from "@arkiv-agent/core";
import type { TargetInfo } from "@arkiv-agent/decode";
import { toSeedRecord } from "./read.ts";

const BATCH = 50;

/** The same signature the profiler groups by: sorted `name:type` pairs. */
export const schemaSigOf = (attrs: readonly { name: string; type: string }[]) => attrs.map((a) => `${a.name}:${a.type}`).sort().join(",");

/** The keys that exist on the node at `block`, with their schema signature and owner. Missing keys are simply absent. */
export async function lookupTargets(client: AnyArkivClient, network: NetworkId, keys: readonly string[], block?: bigint): Promise<Map<string, TargetInfo>> {
  const found = new Map<string, TargetInfo>();
  for (let i = 0; i < keys.length; i += BATCH) {
    const query = keysQuery(keys.slice(i, i + BATCH));
    if (!query) continue;
    const res = await queryPage(client, network, query, { fields: ["owner", "attributes"], ...(block !== undefined && { block }) });
    if (!res.ok) throw new Error(`looking up reference targets: ${res.error.message}`);
    for (const r of res.value.rows.map(toSeedRecord)) found.set(r.key, { schemaSig: schemaSigOf(r.attrs), owner: r.owner });
  }
  return found;
}

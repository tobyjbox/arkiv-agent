import { createHash } from "node:crypto";
import { activeNetwork } from "@arkiv-agent/db";
import { type Decode, getDecodeMetadata, getStoredDecode } from "@arkiv-agent/decode";
import { type DecodeSnapshot, decodeOverview } from "./decode-overview";

const snapshots = new Map<ReturnType<typeof activeNetwork>, { snapshot: DecodeSnapshot; decode: Decode }>();
const stampOf = (m: { indexedBlock: number; computedAtMs: number }) => `${m.indexedBlock}:${m.computedAtMs}`;

/** Keep one projection per network and reuse it until the indexer publishes a new aggregate. */
export function getDecodeSnapshot() {
  const network = activeNetwork();
  const metadata = getDecodeMetadata();
  if (!metadata) return null;
  const cached = snapshots.get(network);
  if (cached?.snapshot.stamp === stampOf(metadata)) return cached;
  const stored = getStoredDecode();
  if (!stored) return null;
  const overview = decodeOverview(stored.value);
  const revision = createHash("sha256").update(JSON.stringify(overview)).digest("base64url");
  const result = { decode: stored.value, snapshot: { overview, revision, indexedBlock: stored.value.indexedBlock, stamp: stampOf(stored) } };
  snapshots.set(network, result);
  return result;
}

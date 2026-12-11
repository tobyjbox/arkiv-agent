import { loadSeedProfile } from "@arkiv-agent/catalogue";
import { activeNetwork, recordDetail } from "@arkiv-agent/db";
import { seededPayload, seededRecordDetail } from "../../../../lib/seeded";
import { indexNotReady, onRequestIndex } from "../../../../lib/db";
import { json } from "../../../../lib/json";

export const dynamic = "force-dynamic";

/**
 * One record as the index holds it, with its create transaction, for Arkiv-Decode's record window.
 * A record seeded at genesis (T06) is not in the index: it is read from the node without its payload,
 * and `?part=payload` reads just the payload, on demand (design/11 §4). Node errors never reach the page.
 */
async function handleGET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const notReady = indexNotReady(request);
  if (notReady) return notReady;
  const { key } = await params;
  const isKey = /^0x[0-9a-fA-F]{64}$/.test(key);
  const network = activeNetwork();
  const headers = { "Cache-Control": "no-store" };
  const isSeededNetwork = loadSeedProfile(network) !== null;
  if (new URL(request.url).searchParams.get("part") === "payload") {
    if (!isKey || !isSeededNetwork) return Response.json({ error: "not found" }, { status: 404 });
    try {
      return json(request, await seededPayload(network, key), { headers });
    } catch {
      return Response.json({ error: "unreadable" }, { status: 502, headers });
    }
  }
  let detail;
  try {
    detail = !isKey ? null : (recordDetail(key) ?? (isSeededNetwork ? await seededRecordDetail(network, key) : null));
  } catch {
    return Response.json({ error: "unreadable" }, { status: 502, headers });
  }
  if (!detail) return Response.json({ error: "not found" }, { status: 404 });
  return json(request, detail, { headers });
}

/** Scoped to the network the request names (T04 index per network). */
export const GET = onRequestIndex(handleGET);

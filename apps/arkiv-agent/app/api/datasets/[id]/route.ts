import { LIVE_RECORDS_MAX } from "@arkiv-agent/catalogue";
import { activeNetwork } from "@arkiv-agent/db";
import { catalogueQuery } from "../../../../lib/catalogue-service";
import { withSeededRecords } from "../../../../lib/seeded";
import { indexNotReady, onRequestIndex } from "../../../../lib/db";
import { json } from "../../../../lib/json";

export const dynamic = "force-dynamic";

/**
 * A dataset's live numbers and newest records, refetched by the detail page on feed changes.
 * `?records=live` answers with the live records instead, a page at a time (attributes only), for Arkiv-Decode's table.
 */
async function handleGET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const notReady = indexNotReady(request);
  if (notReady) return notReady;
  const { id } = await params;
  const q = new URL(request.url).searchParams;
  if (q.get("records") === "live") {
    // Read in pages (`offset`, `limit`), so the table can show how far it has got on a large dataset.
    const whole = (name: string, fallback: number) => { const n = Number(q.get(name)); return Number.isInteger(n) && n >= 0 ? n : fallback; };
    const offset = Math.min(whole("offset", 0), LIVE_RECORDS_MAX);
    const limit = Math.min(whole("limit", LIVE_RECORDS_MAX), LIVE_RECORDS_MAX - offset);
    const data = await catalogueQuery("dataset", id, { limit, offset });
    return data ? json(request, data, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "not found" }, { status: 404 });
  }
  const detail = await catalogueQuery("dataset", id);
  if (!detail || !("dataset" in detail)) return Response.json({ error: "not found" }, { status: 404 });
  // Seeded records (T06) are not in the index: a seeded dataset gets a page of them from the node.
  const live = await withSeededRecords(activeNetwork(), { dataset: detail.dataset, chainHead: detail.chainHead, records: detail.records });
  return json(request, live, { headers: { "Cache-Control": "no-store" } });
}

/** Scoped to the network the request names (T04 index per network). */
export const GET = onRequestIndex(handleGET);

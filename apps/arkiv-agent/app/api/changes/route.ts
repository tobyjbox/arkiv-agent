import { activeNetwork, readFeed } from "@arkiv-agent/db";
import { indexNotReady, onRequestIndex, prismaFor } from "../../../lib/db";
import { json } from "../../../lib/json";

// Change feed for the "feels live" UI (design/02-feels-live.md): poll every 5 s with the last
// `cursor`; no `since` (or a stale one) returns `reset: true` and a fresh cursor.
export const dynamic = "force-dynamic";

async function handleGET(request: Request) {
  const raw = new URL(request.url).searchParams.get("since");
  if (raw !== null && !/^\d{1,15}$/.test(raw)) {
    return Response.json({ error: "since must be a cursor returned by this endpoint" }, { status: 400 });
  }
  const notReady = indexNotReady(request);
  if (notReady) return notReady;
  const feed = await readFeed(prismaFor(activeNetwork()), raw === null ? null : Number(raw));
  return json(request, feed, { headers: { "Cache-Control": "no-store" } });
}

/** Scoped to the network the request names (T04 index per network). */
export const GET = onRequestIndex(handleGET);

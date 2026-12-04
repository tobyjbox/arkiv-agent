import { getCatalogueData } from "../../../lib/catalogue";
import { indexNotReady, onRequestIndex } from "../../../lib/db";
import { json } from "../../../lib/json";

export const dynamic = "force-dynamic";

/** The list's data, refetched by the client when the change feed reports index changes. */
function handleGET(request: Request) {
  return indexNotReady(request) ?? json(request, getCatalogueData(), { headers: { "Cache-Control": "no-store" } });
}

/** Scoped to the network the request names (T04 index per network). */
export const GET = onRequestIndex(handleGET);

import { cataloguePage, catalogueSearch, getCatalogueData } from "../../../lib/catalogue";
import { indexNotReady, onRequestIndex } from "../../../lib/db";
import { json } from "../../../lib/json";

export const dynamic = "force-dynamic";

/** The list's data, refetched by the client when the change feed reports index changes. */
async function handleGET(request: Request) {
  const notReady = indexNotReady(request);
  if (notReady) return notReady;
  const params = new URL(request.url).searchParams;
  const data = await getCatalogueData();
  if (params.get("view") === "search") {
    return json(request, { rows: catalogueSearch(data) }, { headers: { "Cache-Control": "no-store" } });
  }
  const result = params.get("paged") === "1" ? cataloguePage(data, params) : data;
  return json(request, result, { headers: { "Cache-Control": "no-store" } });
}

/** Scoped to the network the request names (T04 index per network). */
export const GET = onRequestIndex(handleGET);

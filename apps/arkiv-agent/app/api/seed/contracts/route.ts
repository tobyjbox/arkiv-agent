import { seededContracts } from "@arkiv-agent/catalogue";
import { activeNetwork } from "@arkiv-agent/db";
import { onRequestIndex } from "../../../../lib/db";
import { json } from "../../../../lib/json";

export const dynamic = "force-dynamic";

/** Seeded verified contracts from the seed facet table (T06), filtered by `chainid`, `compiler` or `name`, `offset` to page. */
async function handleGET(request: Request) {
  const q = new URL(request.url).searchParams;
  const text = (name: string) => q.get(name)?.trim().slice(0, 200) || undefined;
  const chain = Number(q.get("chainid"));
  const page = seededContracts(activeNetwork(), {
    ...(Number.isSafeInteger(chain) && chain > 0 ? { chainid: chain } : {}),
    ...(text("compiler") ? { compiler: text("compiler")! } : {}),
    ...(text("name") ? { name: text("name")! } : {}),
  }, Number(q.get("offset")) || 0);
  return page ? json(request, page, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "no seed facets on this network" }, { status: 404 });
}

/** Scoped to the network the request names. */
export const GET = onRequestIndex(handleGET);

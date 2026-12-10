import { keysQuery, NETWORKS, queryPage } from "@arkiv-agent/core";
import { getDecode } from "@arkiv-agent/decode";
import { arkiv } from "../../../../../lib/ask";
import { indexNotReady, onRequestIndex } from "../../../../../lib/db";
import { json } from "../../../../../lib/json";
import { apiNetwork } from "../../../../../lib/network";

export const dynamic = "force-dynamic";

/** Long enough for a slow node, short enough that the map's "failed" state (with Retry) still comes. */
const READ_MS = 15_000;

/**
 * Arkiv-Decode's record cloud for a seeded dataset (design/11, T11): its example records read live from
 * the node, owner and attributes only (never payloads), since seeded records aren't in the index.
 * Answers in the shape of `/api/datasets/[id]`'s `records`. No RPC URL or node text reaches the client.
 */
async function handleGET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const notReady = indexNotReady(request);
  if (notReady) return notReady;
  const net = apiNetwork(request);
  if ("error" in net) return net.error;
  const headers = { "Cache-Control": "no-store" };
  if (!NETWORKS[net.id].genesisSeeded || NETWORKS[net.id].sdk !== "0.8") return json(request, { error: "No seeded records on this network." }, { headers, status: 404 });
  const { id } = await params;
  const examples = getDecode()?.seeded?.examples;
  // Own keys only: an id like "constructor" or "__proto__" must not reach Object.prototype (T07).
  const keys = examples && Object.hasOwn(examples, id) ? examples[id] : undefined;
  if (!keys) return json(request, { error: "Not a seeded dataset." }, { headers, status: 404 });
  const query = keysQuery(keys);
  if (!query) return json(request, { records: [] }, { headers });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), READ_MS);
  try {
    const res = await queryPage(arkiv(net.id)(controller.signal, () => {}), net.id, query, { fields: ["owner", "attributes"] });
    if (!res.ok) return json(request, { error: `Couldn't read records from ${NETWORKS[net.id].name}.` }, { headers, status: 502 });
    const records = res.value.rows.map((r) => ({
      key: r.key.toLowerCase(), status: "live",
      attributes: (r.attributes ?? []).map((a) => ({ name: a.name, value: typeof a.value === "bigint" ? a.value.toString() : String(a.value) })),
    }));
    return json(request, { records }, { headers });
  } catch {
    return json(request, { error: `Couldn't read records from ${NETWORKS[net.id].name}.` }, { headers, status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

export const GET = onRequestIndex(handleGET);

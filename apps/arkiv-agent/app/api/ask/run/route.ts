import { AskPlanSchema, compile, runAsk, runAskRabdi } from "@arkiv-agent/ask";
import { NETWORKS } from "@arkiv-agent/core";
import { datasetPredicates } from "@arkiv-agent/catalogue";
import { z } from "zod";
import { arkiv, arkivRabdi, brief, explorerUrl } from "../../../../lib/ask";
import { catalogueQuery } from "../../../../lib/catalogue-service";
import { rabdiLimits } from "../../../../lib/ask-limits";
import { apiNetwork } from "../../../../lib/network";
import { snippetChain } from "../../../../lib/network-links";
import { indexNotReady, onRequestIndex } from "../../../../lib/db";
import { refuseCrossSite } from "../../../../lib/guard";
import { json } from "../../../../lib/json";

export const dynamic = "force-dynamic";

const Body = z.object({
  plan: AskPlanSchema,
  cursor: z.string().max(4096).nullish(),
  block: z.string().regex(/^\d{1,12}$/).nullish(),
});

/**
 * Runs a plan live on Arkiv, one page. Takes a plan, never a query string: it is validated and
 * compiled here with the SDK builders, so an edited chip can't smuggle in anything else.
 */
async function handlePOST(request: Request) {
  const refused = refuseCrossSite(request) ?? indexNotReady(request);
  if (refused) return refused;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Expected { plan, cursor?, block? }." }, { status: 400 });
  const net = apiNetwork(request);
  if ("error" in net) return net.error;
  const { plan, cursor, block } = body.data;
  const d = plan.datasetId ? await catalogueQuery("datasetForAsk", plan.datasetId) : null;
  if (d === undefined) return Response.json({ error: "That dataset is no longer in the catalogue." }, { status: 404 });
  const c = compile(plan, d, snippetChain(net.id));
  if (!c.ok) return Response.json({ ok: false, kind: "invalid", message: c.error });
  const compiled = { query: c.value.query, typescript: c.value.typescript, explorerUrl: explorerUrl(net.id, c.value.query) };
  const network = NETWORKS[net.id];
  if (network.sdk === "1.0") {
    // Refused here too, so no NOT or unindexed filter reaches Rabdi's node whatever the client sent (design/08 check 16).
    const limit = rabdiLimits(plan, d ? brief(d).columns : null)[0]
      ?? (d && datasetPredicates(d).some((p) => /(^|[^\w$])not\(/.test(p.code)) ? { message: "Rabdi can't read this dataset with one query: it is picked out by attributes its records lack, and Rabdi's query language has no NOT. Ask on Tiramisu." } : undefined);
    if (limit) return json(request, { ok: false, ...compiled, kind: "refused", message: limit.message });
  }
  const page = network.sdk === "1.0"
    // Keyed or not decides the 429 wording only; the key itself never leaves core's transport.
    ? await runAskRabdi(arkivRabdi, c.value.query, { limit: plan.limit, cursor: cursor ?? null, isKeyed: Boolean(process.env[network.env.key]) })
    : await runAsk(arkiv(net.id), c.value.expression, { limit: plan.limit, cursor: cursor ?? null, block: block ?? null });
  return json(request, page.ok ? { ok: true, ...compiled, ...page.value } : { ok: false, ...compiled, ...page.error });
}

/** Scoped to the network the request names (T04 index per network). */
export const POST = onRequestIndex(handlePOST);

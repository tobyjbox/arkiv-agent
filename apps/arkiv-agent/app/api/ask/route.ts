import { AskPlanSchema, hasAskKey } from "@arkiv-agent/ask";
import { z } from "zod";
import { brief, explorerUrl } from "../../../lib/ask";
import { catalogueQuery } from "../../../lib/catalogue-service";
import { indexNotReady, onRequestIndex } from "../../../lib/db";
import { apiNetwork } from "../../../lib/network";
import { createRateLimit, refuseCrossSite } from "../../../lib/guard";
import { json } from "../../../lib/json";

export const dynamic = "force-dynamic";

const Body = z.object({
  question: z.string().trim().min(1).max(500),
  scope: z.string().max(32).nullish(),
  previous: AskPlanSchema.nullish(),
});

/** Claude calls per minute from this process (the keyless rules path is not limited). */
const takeClaudeCall = createRateLimit(20);

/** Question → interpretation (no chain read yet), so the screen can show it before results arrive. */
async function handlePOST(request: Request) {
  const refused = refuseCrossSite(request) ?? indexNotReady(request);
  if (refused) return refused;
  if (hasAskKey() && !takeClaudeCall()) return Response.json({ error: "Too many questions this minute. Try again shortly." }, { status: 429 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Expected { question, scope?, previous? }." }, { status: 400 });
  const net = apiNetwork(request);
  if ("error" in net) return net.error;
  const { result, examples, dataset, labels } = await catalogueQuery("ask", body.data.question, body.data.scope ?? null, body.data.previous ?? null);
  if (!result.ok) return Response.json({ ...result, examples });
  return json(request, { ...result, dataset: dataset ? brief(dataset, new Set(labels)) : null, explorerUrl: explorerUrl(net.id, result.query) });
}

/** Scoped to the network the request names (T04 index per network). */
export const POST = onRequestIndex(handlePOST);

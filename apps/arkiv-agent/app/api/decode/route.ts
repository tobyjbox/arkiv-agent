import { indexNotReady, onRequestIndex } from "../../../lib/db";
import { decodeProjectDetails } from "../../../lib/decode-overview";
import { getDecodeSnapshot } from "../../../lib/decode-snapshot";
import { json } from "../../../lib/json";

export const dynamic = "force-dynamic";

export const GET = onRequestIndex((request: Request) => {
  const unavailable = indexNotReady(request);
  if (unavailable) return unavailable;
  const result = getDecodeSnapshot();
  const params = new URL(request.url).searchParams;
  const headers = { "Cache-Control": "no-store" };
  const project = params.get("project");
  if (project !== null) {
    const details = result && decodeProjectDetails(result.decode, project);
    return details ? json(request, details, { headers })
      : json(request, { error: "Project not found in Decode." }, { headers, status: 404 });
  }
  if (!result) return json(request, { error: "Decode is still being computed." }, { headers, status: 503 });
  const { stamp, revision, indexedBlock, overview } = result.snapshot;
  if (params.get("revision") === revision) {
    if (params.get("stamp") === stamp) return new Response(null, { status: 204, headers });
    return json(request, { stamp, revision, indexedBlock }, { headers });
  }
  return json(request, { stamp, revision, indexedBlock, overview }, { headers });
});

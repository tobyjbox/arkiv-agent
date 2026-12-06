import { getDecodeWriterGroups } from "@arkiv-agent/decode";
import { indexNotReady, onRequestIndex } from "../../../../lib/db";
import { json } from "../../../../lib/json";

export const dynamic = "force-dynamic";

export const GET = onRequestIndex((request: Request) => indexNotReady(request)
  ?? json(request, { groups: getDecodeWriterGroups() }, { headers: { "Cache-Control": "no-store" } }));

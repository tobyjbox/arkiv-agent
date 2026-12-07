import { DecodeView } from "../../components/decode/decode-view";
import { ResultsPending } from "../../components/ui/results-pending";
import { isIndexReady, onPageIndex } from "../../lib/db";
import { getDecodeSnapshot } from "../../lib/decode-snapshot";
import { titled } from "../../lib/metadata";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titled("Arkiv-Decode");

async function renderDecodePage() {
  if (!(await isIndexReady())) return null;
  const result = getDecodeSnapshot();
  if (!result) return <ResultsPending title="Arkiv-Decode" />;
  return <DecodeView initial={result.snapshot} />;
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function DecodePage() {
  return onPageIndex(() => renderDecodePage());
}

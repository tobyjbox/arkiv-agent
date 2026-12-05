import { Suspense } from "react";
import { CatalogueView } from "../../components/catalogue/catalogue-view";
import { getCatalogueData } from "../../lib/catalogue";
import { isIndexReady, pageNetwork, onPageIndex } from "../../lib/db";
import { cliCommand, NETWORKS } from "../../lib/network";
import { titled } from "../../lib/metadata";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titled("Data catalogue");

/** Server-rendered first paint (no skeleton); the client view keeps it live. */
async function renderCataloguePage({ searchParams }: { searchParams: Promise<{ missing?: string }> }) {
  if (!(await isIndexReady())) return null;
  const data = getCatalogueData();
  const network = await pageNetwork();
  const name = NETWORKS[network].name;
  const isMissing = (await searchParams).missing === "1";
  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 pb-10 pt-10 sm:px-6">
      <header>
        <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Data catalogue</h1>
        <p className="mt-1 text-text-secondary">What&apos;s stored on Arkiv, who writes it, and how fresh it is.</p>
      </header>
      {isMissing && <p role="status" className="rounded-md px-4 py-2 caption tint-info">That dataset isn&apos;t on {name}. Showing the {name} catalogue.</p>}
      {data.summary.indexedBlock === 0 ? (
        <div className="rounded-md bg-surface p-8">
          <h2 className="text-[20px] font-semibold">Building the index</h2>
          <p className="mt-2 text-text-secondary">ArkivAgent is reading Arkiv from its first block. Run <code className="font-mono">{cliCommand("index", network)}</code>; this page fills in as datasets are found.</p>
        </div>
      ) : (
        <Suspense>
          <CatalogueView initial={data} />
        </Suspense>
      )}
    </div>
  );
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function CataloguePage(props: { searchParams: Promise<{ missing?: string }> }) {
  return onPageIndex(() => renderCataloguePage(props));
}

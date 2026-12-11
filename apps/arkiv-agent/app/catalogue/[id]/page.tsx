import { datasetPredicates, datasetSnippet, rabdiSnippet } from "@arkiv-agent/catalogue";
import { AlertTriangle, ExternalLink, Sparkles } from "lucide-react";
import { NetLink } from "../../../components/shell/network-context";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NETWORKS, onNetwork } from "../../../lib/network";
import { ActivityChart } from "../../../components/dataset/activity-chart";
import { cache, Suspense } from "react";
import { AiSummary, AiSummarySkeleton } from "../../../components/dataset/ai-summary";
import { DatasetLive } from "../../../components/dataset/dataset-live";
import { SchemaTable } from "../../../components/dataset/schema-table";
import { SdkSnippet } from "../../../components/dataset/sdk-snippet";
import { CopyButton } from "../../../components/ui/copy-button";
import { catalogueQuery } from "../../../lib/catalogue-service";
import { isIndexReady, pageNetwork, onPageIndex } from "../../../lib/db";
import { BLOCK_SECONDS, formatCount, middle, percent } from "../../../lib/format";
import { titled } from "../../../lib/metadata";
import { dataExplorerQuery, snippetChain } from "../../../lib/network-links";
import { plainName, projectName, signalOf } from "../../../lib/project-name";
import { InferredEvidence, PreviouslyShownAs, ProjectNameText } from "../../../components/ui/project-name";
import { SeededStrip } from "../../../components/shell/seeded-strip";
import { SKIPPED_NOTE, withSeededRecords } from "../../../lib/seeded";
import { isSeededOnly, SEEDED_AT_GENESIS } from "../../../lib/record-times";
import { type ContractOptions, SeededContracts } from "../../../components/dataset/seeded-contracts";
import { loadSeedProfile } from "@arkiv-agent/catalogue";

export const dynamic = "force-dynamic";

/** One lookup per request, shared by the title and the page. */
const datasetFor = cache((id: string) => catalogueQuery("datasetPage", id));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (!(await isIndexReady())) return {};
  const { id } = await params;
  const detail = await onPageIndex(() => datasetFor(id));
  const name = detail ? projectName(detail.dataset.project, new Set(detail.labels)) : null;
  // An inferred project leads the title in its plain form, so a tab never shows the guess unmarked.
  return titled(!detail ? "Dataset not found" : name?.kind === "inferred" ? `${plainName(name)} · ${detail.dataset.name}` : detail.dataset.name);
}

async function renderDatasetPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ switched?: string }> }) {
  if (!(await isIndexReady())) return null;
  const { id } = await params;
  const detail = await datasetFor(id);
  // Arrived by a network switch and this network hasn't got it: its catalogue, saying so (design/08 §1).
  if (!detail && (await searchParams).switched === "1") redirect(onNetwork("/catalogue?missing=1", await pageNetwork()));
  if (!detail) notFound();
  const { dataset: d, chainHead, activity } = detail;
  const network = await pageNetwork();
  // Seeded records (T06) are not in the index: a seeded dataset shows a page of them read from the node.
  const live = await withSeededRecords(network, { dataset: d, chainHead, records: detail.records });
  const contracts = d.seeded && d.discriminator?.value === "verified_contract" ? contractOptions(network) : null;
  // An SDK 1.0 network (Rabdi) gets 1.0 code, never Tiramisu's 0.8.1 (design/08 §2).
  const isSdk1 = NETWORKS[network].sdk === "1.0";
  const snippet = isSdk1 && !d.unqueryable
    ? rabdiSnippet(datasetPredicates(d), d.schema.filter((f) => f.indexed === false).map((f) => f.name))
    : datasetSnippet(d, snippetChain(network));
  const explorer = dataExplorerQuery(network, snippet.query);
  const seededOnly = isSeededOnly(d);
  const isActive = !seededOnly && (chainHead - d.lastWriteBlock) * BLOCK_SECONDS < 3_600;
  const name = projectName(d.project, new Set(detail.labels));

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 pb-10 pt-8 sm:px-6">
      <header className="space-y-3">
        <nav aria-label="Breadcrumb" className="caption text-text-tertiary">
          <NetLink href="/catalogue" className="hover:text-text-primary">← Catalogue</NetLink> / <ProjectNameText n={name} className="align-bottom" /> / {d.name}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">{d.name}</h1>
          <span className={`caption rounded-full px-2 py-0.5 ${d.liveCount === 0 ? "tint-warn" : isActive ? "tint-live" : "border border-border-default text-text-secondary"}`}>
            {d.liveCount === 0 ? "All expired" : seededOnly ? SEEDED_AT_GENESIS : isActive ? "● Active" : "Quiet"}
          </span>
          {!d.unqueryable && <div className="ml-auto flex gap-2">
            <NetLink href={`/ask?scope=${d.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-ai/40 px-4 text-text-primary hover:bg-raised">
              <Sparkles size={16} className="text-ai" aria-hidden /> Ask about this dataset
            </NetLink>
            <a href="#read" className="inline-flex h-9 items-center rounded-md bg-accent-fill hover:bg-accent-fill-hover px-4 font-medium text-on-accent">Copy SDK snippet</a>
            {explorer && <a href={explorer} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-default px-4 text-text-primary hover:bg-raised">
              <ExternalLink size={16} className="text-info" aria-hidden /> Open Data Explorer<span className="sr-only"> (opens in a new tab)</span>
            </a>}
          </div>}
        </div>
        {name.kind === "inferred" ? <InferredHeader n={name} /> : <p className="flex flex-wrap items-center gap-2 text-text-secondary">
          <span className={d.project.method === "creator" ? "font-mono" : ""}>{name.text}</span>
          {d.project.method === "creator" && <CopyButton value={d.project.label} label="Copy wallet address" />}
          <span>· attributed by {d.project.method === "label" ? `the ${d.project.labelAttr} label` : "creator wallet"} · {percent(d.project.confidence)} confidence</span>
          {d.project.conflictWallets && (
            <span className="flex items-center gap-1 text-warn"><AlertTriangle size={14} aria-hidden />label used by {d.project.conflictWallets} unrelated wallets</span>
          )}
        </p>}
        {d.project.method === "label" && <PreviouslyShownAs label={d.project.label} previous={d.project.previousInferred} />}
      </header>
      <SeededStrip />

      {d.liveCount === 0 && (
        <p className="rounded-md px-4 py-2.5 tint-warn">All records in this dataset have expired. Showing what ArkivAgent saw last, up to block {formatCount(d.lastWriteBlock)}.</p>
      )}
      {d.unqueryable && <p className="rounded-md px-4 py-2.5 tint-info">Browse-only: one query can&apos;t read this dataset back from Arkiv yet. {d.unqueryable}</p>}

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7"><Suspense fallback={<AiSummarySkeleton />}><AiSummary id={d.id} /></Suspense></div>
        <div className="xl:col-span-5"><DatasetLive initial={live} part="stats" /></div>
      </div>

      <section aria-labelledby="schema" className="space-y-3">
        <h2 id="schema" className="text-[20px] font-semibold">Schema</h2>
        <SchemaTable fields={d.schema} />
      </section>

      <ActivityChart writes={activity.writes} expiries={activity.expiries} seededOnly={seededOnly} />

      {contracts && (
        <section aria-labelledby="contracts" className="space-y-3">
          <h2 id="contracts" className="text-[20px] font-semibold">Verified contracts</h2>
          <SeededContracts total={d.seeded?.records ?? d.liveCount} options={contracts} />
        </section>
      )}

      <section aria-labelledby="recent" className="space-y-3">
        <h2 id="recent" className="text-[20px] font-semibold">{d.seeded ? "Records" : "Recent records"}</h2>
        {d.seeded && (live.seededSkipped
          ? <p className="caption rounded-sm px-2 py-1 tint-warn">{SKIPPED_NOTE}</p>
          : <p className="caption text-text-tertiary">Seeded at genesis: a page of records read live from the node, in the node&apos;s order (not newest first).</p>)}
        <DatasetLive initial={live} part="records" />
      </section>

      <SdkSnippet typescript={snippet.typescript} query={snippet.query} caption={`${isSdk1 ? "SDK 1.0" : "SDK 0.8.1"} · ${NETWORKS[network].name}`} />
    </div>
  );
}

/** Filter choices for the verified-contract browser: the seed profile's most common values. */
function contractOptions(network: Parameters<typeof loadSeedProfile>[0]): ContractOptions {
  const fields = loadSeedProfile(network)?.datasets.filter((x) => x.kind === "verified_contract").map((x) => x.fields) ?? [];
  const top = (name: string) => [...new Set(fields.flatMap((f) => f[name]?.top.value.map(([v]) => v) ?? []))];
  return { chains: top("chainid"), compilers: top("compilerversion"), names: top("name") };
}

/** An inferred project (design/10 row 4): marked name, wallet line with copy, attribution, evidence inline. */
function InferredHeader({ n }: { n: Extract<ReturnType<typeof projectName>, { kind: "inferred" }> }) {
  return (
    <div className="space-y-1 text-text-secondary">
      <p className="flex flex-wrap items-center gap-2">
        <ProjectNameText n={n} tag="text" className="text-text-primary" />
        <span>· name inferred from {signalOf(n.evidence)} · {percent(n.evidence.confidence)} confidence</span>
      </p>
      <p className="flex flex-wrap items-center gap-2 caption text-text-tertiary">
        <span className="font-mono">{middle(n.key)}</span><CopyButton value={n.key} label={n.evidence.rawLabel ? "Copy label" : "Copy wallet address"} />
      </p>
      <p className="max-w-[72ch] caption text-text-tertiary"><InferredEvidence n={n} isInline /></p>
    </div>
  );
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function DatasetPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ switched?: string }> }) {
  return onPageIndex(() => renderDatasetPage(props));
}

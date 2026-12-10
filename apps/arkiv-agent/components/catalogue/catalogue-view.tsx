"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CataloguePageData, DatasetRow as Row } from "../../lib/catalogue";
import { domainLabel, FRESHNESS, isDomain, SORTS, type Sort, type View, viewFromParams, viewToParams, writeAgeSeconds } from "../../lib/catalogue-filter";
import { formatCount } from "../../lib/format";
import { useLive, useSecondsSince } from "../live/live-provider";
import { DatasetRow } from "./dataset-row";
import { DecodeProgress } from "./decode-progress";
import { FilterPopover } from "./filter-popover";
import { StatTiles } from "./stat-tiles";
import { useLiveRows } from "./use-live-rows";
import { NetAnchor, useNetHref, useNetwork } from "../shell/network-context";
import { historyPercent } from "../../lib/history-copy";
import { isSummary, SEEDED_EMPTY_CATALOGUE } from "../../lib/summary-copy";
import { plainName, projectName } from "../../lib/project-name";
import { ProjectNameText } from "../ui/project-name";

export function CatalogueView({ initial }: { initial: CataloguePageData }) {
  const net = useNetHref();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  const view = useMemo(() => viewFromParams(new URLSearchParams(query)), [query]);
  const href = (params: string) => net(params ? `${path}?${params}` : path);
  const setView = (patch: Partial<View>) => router.replace(href(viewToParams({ ...view, ...patch })), { scroll: false });
  const [search, setSearch] = useState(view.q);
  // Flips at once; the URL (and the page it renders) follows a moment later, then this follows the URL.
  const [hidesLoadGen, setHidesLoadGen] = useState(!view.showLoadGen);
  useEffect(() => setHidesLoadGen(!view.showLoadGen), [view.showLoadGen]);
  useEffect(() => setSearch(view.q), [view.q]);
  const goTo = (page: number) => {
    const next = new URLSearchParams(viewToParams(view));
    if (page > 1) next.set("page", String(page));
    list.current?.scrollTo({ top: 0 });
    router.push(href(next.toString()), { scroll: false });
  };

  const live = useLive();
  const sinceSync = useSecondsSince(live.syncedAt) ?? 0;
  const list = useRef<HTMLDivElement>(null);
  const { data, flashes, pending, applyPending, isRefreshing, announcement } = useLiveRows(initial, query, live.version, list);
  const ageOf = (r: Row) => writeAgeSeconds(r, data.summary.chainHead, sinceSync);
  const { rows, summary: s, options } = data;
  const names = useMemo(() => new Map(data.names), [data.names]);
  const nameOf = (key: string) => names.get(key) ?? projectName({ label: key, method: "creator" });
  // One polite region for the page (Pattern 6): list updates and the decode bar both speak through it.
  const [spoken, setSpoken] = useState("");
  useEffect(() => { if (announcement) setSpoken(announcement); }, [announcement]);

  return (
    <div className="space-y-6">
      <p className="sr-only" aria-live="polite">{spoken}</p>
      <StatTiles tiles={[
        { label: "Datasets", value: s.datasets, tooltip: "Datasets with decoded records, load generators excluded. From ArkivAgent index." },
        { label: "Live records", value: s.liveRecords, tooltip: `Excludes expired and deleted. From ArkivAgent index, block ${formatCount(s.indexedBlock)}.` },
        { label: "Projects", value: s.projects, tooltip: "Distinct project labels or writer wallets, load generators excluded." },
        { label: "Writes / 24h", value: s.writes24h, series: s.hourlyWrites24h, tooltip: "Records created in the last 24 hours, load generators excluded." },
      ]} />

      <DecodeProgress onAnnounce={setSpoken} />

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-64 flex-1 items-center">
          <Search size={16} className="absolute left-3 text-text-tertiary" aria-hidden />
          <span className="sr-only">Search datasets</span>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setView({ q: e.target.value }); }} placeholder="Search datasets, attributes, projects…"
            className="h-9 w-full rounded-sm border border-border-control bg-raised pl-9 pr-3 outline-none placeholder:text-text-tertiary focus:border-accent" />
        </label>
        <FilterPopover label="Project" options={options.project} selected={view.project} onChange={(project) => setView({ project })}
          render={(key) => <ProjectNameText n={nameOf(key)} tag="text" />} />
        <FilterPopover label="Domain" options={options.domain} selected={view.domain} onChange={(domain) => setView({ domain: domain.filter(isDomain) })} render={domainLabel} />
        <FilterPopover label="Ownership" options={options.ownership} selected={view.ownership} onChange={(ownership) => setView({ ownership })} />
        <FilterPopover label="Freshness" isSingle options={Object.entries(FRESHNESS)} selected={view.freshness ? [view.freshness] : []}
          onChange={([f]) => setView({ freshness: (f as View["freshness"]) ?? null })} />
        <FilterPopover label="Content type" options={options.content} selected={view.content} onChange={(content) => setView({ content })} />
        {/* Always here, so hiding load generators can be undone and redone (T02, A48); checked by default. Same control as Insights'. */}
        <label className={`flex h-8 cursor-pointer items-center gap-2 rounded-sm border px-3 ${hidesLoadGen ? "border-accent text-text-primary" : "border-border-control text-text-secondary"} hover:text-text-primary`}
          title="Wallets with over 5,000 creates in the last 7 days (Arkiv's load generators). Their datasets are left out unless you show them.">
          <input type="checkbox" checked={hidesLoadGen} onChange={(e) => { setHidesLoadGen(e.target.checked); setView({ showLoadGen: !e.target.checked }); }} className="size-4 accent-[var(--color-accent)]" />
          Hide load generators{data.loadGenerators ? ` · ${formatCount(data.loadGenerators)}` : ""}
        </label>
        <label className="flex h-8 items-center gap-2 rounded-sm border border-border-control px-3 text-text-secondary">
          <span>Sort</span>
          <select value={view.sort} onChange={(e) => setView({ sort: e.target.value as Sort })} className="bg-transparent text-text-primary outline-none">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k} className="bg-overlay">{v}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 caption text-text-secondary">
        {(view.ownership.length + view.project.length + view.domain.length + view.content.length > 0 || view.freshness) && <span>Active filters:</span>}
        {view.ownership.map((o) => <Chip key={o} onRemove={() => setView({ ownership: view.ownership.filter((x) => x !== o) })}>Ownership: {o}</Chip>)}
        {view.project.map((p) => (
          <Chip key={p} label={`Project: ${plainName(nameOf(p), true)}`} onRemove={() => setView({ project: view.project.filter((x) => x !== p) })}>
            Project: <ProjectNameText n={nameOf(p)} />
          </Chip>
        ))}
        {view.domain.map((d) => <Chip key={d} label={`Domain: ${domainLabel(d)}`} onRemove={() => setView({ domain: view.domain.filter((x) => x !== d) })}>Domain: {domainLabel(d)}</Chip>)}
        {view.freshness && <Chip onRemove={() => setView({ freshness: null })}>{FRESHNESS[view.freshness]}</Chip>}
        {view.content.map((c) => <Chip key={c} onRemove={() => setView({ content: view.content.filter((x) => x !== c) })}>{c}</Chip>)}
        <span className="ml-auto">{formatCount(data.total)} datasets</span>
      </div>

      <div className="relative overflow-hidden rounded-md bg-surface">
        {isRefreshing && <div className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden" aria-hidden><div className="h-full w-1/3 bg-accent [animation:progress_1.2s_linear_infinite] motion-reduce:animate-none" /></div>}
        {pending > 0 && (
          <button type="button" onClick={applyPending} className="w-full border-b border-border-subtle bg-raised px-4 py-2 text-left text-accent">
            ↑ {pending > 8 ? `${pending} updates` : `${pending} updated dataset${pending === 1 ? "" : "s"}`} · Show
          </button>
        )}
        {/* Its own scroll pane, about a screen tall, so the page doesn't grow with the number of datasets. */}
        <div ref={list} role="region" aria-label="Datasets" tabIndex={0} className="max-h-[max(20rem,calc(100dvh-7rem))] overflow-auto focus-visible:outline-offset-[-2px]">
          {rows.length ? (
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="label text-left text-text-secondary [&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:bg-surface [&>th]:shadow-[inset_0_-1px_0_var(--color-border-subtle)]">
                  <th className="px-3 py-2.5">Dataset</th><th className="px-3 py-2.5">Project</th><th className="px-3 py-2.5 text-right">Live</th>
                  <th className="px-3 py-2.5 text-right">Writers</th><th className="hidden px-3 py-2.5 text-right md:table-cell">Lifetime</th><th className="px-3 py-2.5 text-right">Last write</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => <DatasetRow key={r.id} row={r} name={nameOf(r.project.label)} ageSeconds={ageOf(r)} description={r.description ?? undefined} flash={flashes.get(r.id) ?? null} onPrefetch={() => router.prefetch(net(`/catalogue/${r.id}`))} />)}
              </tbody>
            </table>
          ) : (
            <NoResults view={view} onClear={() => router.replace(net(path), { scroll: false })} isEmpty={!data.hasDatasets} />
          )}
        </div>
        {data.pages > 1 && (
          <nav aria-label="Catalogue pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle px-3 py-2 caption text-text-secondary">
            <span aria-live="polite">Page {formatCount(data.page)} of {formatCount(data.pages)}</span>
            <div className="flex gap-2">
              <button type="button" disabled={data.page === 1} onClick={() => goTo(data.page - 1)} className="min-h-11 rounded-sm border border-border-control px-3 text-text-primary hover:bg-raised disabled:opacity-50 sm:min-h-8">Previous</button>
              <button type="button" disabled={data.page === data.pages} onClick={() => goTo(data.page + 1)} className="min-h-11 rounded-sm border border-border-control px-3 text-text-primary hover:bg-raised disabled:opacity-50 sm:min-h-8">Next</button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

function Chip({ children, onRemove, label }: { children: React.ReactNode; onRemove: () => void; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border-default py-0.5 pl-2.5 pr-1 text-text-primary">
      {children}
      <button type="button" onClick={onRemove} aria-label={`Remove filter ${label ?? String(children)}`} className="rounded-full p-0.5 hover:bg-raised"><X size={12} /></button>
    </span>
  );
}

function NoResults({ view, onClear, isEmpty }: { view: View; onClear: () => void; isEmpty: boolean }) {
  if (isEmpty) return <EmptyCatalogue />;
  return (
    <div className="space-y-3 p-10 text-center">
      <p className="text-text-primary">No datasets match{view.q ? ` '${view.q}'` : " these filters"}.</p>
      <div className="flex items-center justify-center gap-4">
        <button type="button" onClick={onClear} className="text-accent hover:underline">Clear filters</button>
        {view.q && <NetAnchor href={`/ask?q=${encodeURIComponent(view.q)}`} className="text-ai hover:underline">Ask Arkiv instead</NetAnchor>}
      </div>
    </div>
  );
}

/**
 * Never "nothing on Arkiv" while history loads: say how much is loaded (design/08 §2). On a summary
 * network the seeded records aren't in the index at all, so say that instead (design/11 §5).
 */
function EmptyCatalogue() {
  const { id, history } = useNetwork();
  return (
    <div className="p-10 text-center text-text-secondary">
      {history.state === "loading" ? `No datasets found yet · history ${historyPercent(history)}% loaded`
        : isSummary(id) ? SEEDED_EMPTY_CATALOGUE
        : "No datasets decoded yet. The indexer is still reading Arkiv; this list fills in as it goes."}
    </div>
  );
}

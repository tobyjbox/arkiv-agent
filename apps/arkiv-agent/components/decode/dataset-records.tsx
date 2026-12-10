"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { formatCount, middle } from "../../lib/format";
import { RecordSummary } from "./record-summary";
import { SplitHandle, useSummarySplit } from "./summary-splitter";
import { NetAnchor, useNetHref, useNetwork } from "../shell/network-context";

type Row = { key: string; createdAtBlock: number; attributes: { name: string; value: string }[] };
type Loaded = { total: number; records: Row[] };
/** Records asked for per request, and the most the table holds (the API's own cap). */
const PAGE = 200;
const MAX = 2_000;
/** The first answer's share of the progress bar, and the fastest the bar may cross its whole length. */
const FIRST = 0.35;
const FULL_MS = 900;

/**
 * Every live record of one dataset as a table: one row per record, one column per attribute name.
 * Values are rendered as text by React, so nothing a record holds can run as markup.
 */
/**
 * `project`: the plain-text form of the dataset's project when its name is inferred, for the record summary.
 * `isSeeded`: a seeded dataset (design/11), whose records aren't in the index: its sample records are read
 * live from the node instead, owner and attributes only.
 */
export function DatasetRecords({ id, live, project = null, isSeeded = false }: { id: string; live: number; project?: string | null; isSeeded?: boolean }) {
  const net = useNetHref();
  const { name: networkName } = useNetwork();
  const [data, setData] = useState<Loaded | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The record whose summary is open in the panel beside the table (A28), and the row to hand focus
  // back to once it closes.
  const [open, setOpen] = useState<string | null>(null);
  const table = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const returnTo = useRef<string | null>(null);
  const close = () => { returnTo.current = open; setOpen(null); };
  useEffect(() => {
    if (open !== null || returnTo.current === null) return;
    const key = returnTo.current;
    returnTo.current = null;
    table.current?.querySelector<HTMLButtonElement>(`tr[data-key="${CSS.escape(key)}"] button`)?.focus();
  }, [open]);
  // Esc closes the summary from anywhere in the records and is marked handled, so full screen stays.
  const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape" && open !== null) { e.preventDefault(); e.stopPropagation(); close(); } };

  // Read a page at a time, so a large dataset shows how far the read has got.
  const [progress, setProgress] = useState({ read: 0, of: Math.min(live, MAX) });
  useEffect(() => {
    const stop = new AbortController();
    void (async () => {
      if (isSeeded) {
        const r = await fetch(net(`/api/decode/records/${encodeURIComponent(id)}`), { cache: "no-store", signal: stop.signal });
        if (!r.ok) throw new Error(String(r.status));
        const sample = ((await r.json()) as { records: Omit<Row, "createdAtBlock">[] }).records.map((x) => ({ ...x, createdAtBlock: 0 }));
        setProgress({ read: sample.length, of: sample.length });
        setData({ total: sample.length, records: sample });
        return;
      }
      const records: Row[] = [];
      let total = 0;
      do {
        const r = await fetch(net(`/api/datasets/${encodeURIComponent(id)}?records=live&offset=${records.length}&limit=${PAGE}`), { cache: "no-store", signal: stop.signal });
        if (!r.ok) throw new Error(String(r.status));
        const page = (await r.json()) as Loaded;
        total = page.total;
        records.push(...page.records);
        setProgress({ read: records.length, of: Math.min(total, MAX) });
        if (page.records.length < PAGE) break;
      } while (records.length < Math.min(total, MAX));
      setData({ total, records });
    })().catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [id, attempt]);

  // The bar's share of the whole job. The first answer carries the set-up cost (the server may be
  // re-reading the index), so it is worth FIRST of the bar; the remaining pages split the rest. While
  // an answer is awaited the bar keeps creeping towards that step's end, slowing as it nears it, so a
  // long wait shows as movement and not as a stall at 0%. It never claims a step that has not landed.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const pages = Math.max(1, Math.ceil(progress.of / PAGE));
    const done = Math.min(pages, Math.ceil(progress.read / PAGE));
    const at = (n: number) => (n <= 0 ? 0 : pages === 1 || n >= pages ? 1 : FIRST + (1 - FIRST) * ((n - 1) / (pages - 1)));
    // Everything has arrived: finish the climb whatever the page arithmetic says.
    const [from, to] = data ? [1, 1] : [at(done), at(done + 1)];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(from); return; }
    const since = performance.now();
    let last = since;
    // A timer, not animation frames: frames stop while the tab is hidden, and the table must still arrive.
    const timer = setInterval(() => {
      const now = performance.now();
      const target = from + (to - from) * 0.92 * (1 - Math.exp(-(now - since) / 900));
      const gain = (now - last) / FULL_MS;
      last = now;
      setShown((v) => Math.min(Math.max(target, from), v + gain));
    }, 33);
    return () => clearInterval(timer);
  }, [progress, data]);
  const isCounting = progress.of > 0 && shown < 0.999;
  const split = useSummarySplit(area, data !== null && !isCounting);

  // Columns: attribute names, the ones most records carry first.
  const columns = useMemo(() => {
    const seen = new Map<string, number>();
    for (const r of data?.records ?? []) for (const a of r.attributes) seen.set(a.name, (seen.get(a.name) ?? 0) + 1);
    return [...seen].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [data]);

  if (hasFailed && isSeeded) return <p className="text-text-secondary">Couldn&apos;t read records from {networkName}. <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="text-accent hover:underline">Retry</button></p>;
  if (hasFailed) return <p className="text-text-secondary">Its records could not be read. <NetAnchor href={`/catalogue/${id}`} className="text-accent hover:underline">Open the dataset</NetAnchor></p>;
  if (!data || isCounting) {
    const share = Math.min(1, shown);
    return (
      // The same bar as "Decoding records" on the Catalogue: spinner and label, count and percent, a
      // teal-to-violet fill with a moving sheen, quarter marks, and a bright marker at the leading edge.
      <div className="rounded-md border border-border-default bg-surface px-3 py-3 sm:px-4" aria-busy="true">
        <div className="flex items-center gap-2">
          <span className="decode-spin size-3 rounded-full border-2 border-accent border-t-accent/25" aria-hidden />
          <span className="label text-text-secondary">Reading records</span>
          <span className="ml-auto whitespace-nowrap leading-4 tabular-nums">
            <span className="font-mono text-[13px] text-text-primary">{formatCount(progress.read)} / {formatCount(progress.of)} · </span>
            <span className="font-semibold text-text-primary">{Math.round(share * 100)}%</span>
          </span>
        </div>
        <div role="progressbar" aria-label="Reading the records" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}
          className="relative mt-1.5 h-1.5 rounded-full bg-raised ring-1 ring-border-subtle ring-inset">
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <div className="decode-fill-active absolute inset-0 origin-left rounded-full" style={{ transform: `scaleX(${share})` }} />
            <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${share * 100}%` }}>
              <div className="decode-sheen absolute inset-0" />
            </div>
            {[25, 50, 75].map((p) => <span key={p} className="absolute top-1/2 h-0.5 w-px -translate-y-1/2 bg-border-subtle" style={{ left: `${p}%` }} />)}
          </div>
          <div className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${(share - 1) * 100}%)` }}>
            <span className="decode-breathe absolute -right-px -top-[3px] h-3 w-0.5 rounded-full bg-focus shadow-[0_0_8px_color-mix(in_srgb,var(--color-accent)_35%,transparent)]" />
          </div>
        </div>
        <p className="caption mt-1.5 text-text-tertiary">{progress.read === 0 ? "Getting the dataset ready" : `${formatCount(progress.of - progress.read)} waiting`}</p>
      </div>
    );
  }
  if (data.records.length === 0 && isSeeded) return <p className="text-text-secondary">No sample records stored for this seeded dataset.</p>;
  if (data.records.length === 0) return <p className="text-text-secondary">No live records right now. <NetAnchor href={`/catalogue/${id}`} className="text-accent hover:underline">Open the dataset</NetAnchor></p>;

  const isCut = data.records.length < data.total;
  return (
    <>
      <p className="caption text-text-secondary">
        {isSeeded ? `${formatCount(data.total)} sample record${data.total === 1 ? "" : "s"} of ${formatCount(live)} seeded at genesis, read live from ${networkName}` : isCut ? `The newest ${formatCount(data.records.length)} of ${formatCount(data.total)} live records` : `${formatCount(data.total)} live record${data.total === 1 ? "" : "s"}, newest first`}
        {" · "}click a row for its summary{" · "}<NetAnchor href={`/catalogue/${id}`} className="text-accent hover:underline">Open dataset</NetAnchor>
      </p>
      {/* The summary sits right of the table, inside the pane and never taller than it. Where the pane
          is narrow (pane at side, a phone) the summary takes the pane's width instead, until closed. */}
      <div className="@container flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
        <div ref={area} style={split.style} className="flex min-h-0 flex-1">
          <div ref={table} className={`min-h-0 min-w-0 flex-1 overflow-auto rounded-sm border border-border-subtle ${open ? "hidden @xl:block" : ""}`} tabIndex={0} role="region" aria-label="Live records">
            <table className="w-max min-w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-raised">
                <tr>
                  <th scope="col" title="Position by age among the live records: the newest has the highest number" className="label whitespace-nowrap px-2.5 py-2 font-medium text-text-tertiary">#</th>
                  <th scope="col" className="label whitespace-nowrap px-2.5 py-2 font-medium text-text-tertiary">Record</th>
                  {columns.map((c) => <th key={c} scope="col" className="label whitespace-nowrap px-2.5 py-2 font-medium text-text-tertiary">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.records.map((r, i) => {
                  const values = new Map(r.attributes.map((a) => [a.name, a.value]));
                  return (
                    <tr key={r.key} data-key={r.key} onClick={() => setOpen(r.key)} className={`cursor-pointer border-t border-border-subtle ${open === r.key ? "bg-accent/15 shadow-[inset_3px_0_0_var(--color-accent)]" : "hover:bg-raised/60"}`}>
                      <td className="caption px-2.5 py-1.5 tabular-nums text-text-tertiary">{formatCount(data.total - i)}</td>
                      <td className="mono-sm whitespace-nowrap px-2.5 py-1.5" title={r.key}><button type="button" onClick={(e) => { e.stopPropagation(); setOpen(r.key); }} className="text-accent hover:underline" aria-label={`Open record ${r.key}`} aria-current={open === r.key ? "true" : undefined}>{middle(r.key)}</button></td>
                      {columns.map((c) => {
                        const v = values.get(c);
                        return <td key={c} className="mono-sm max-w-[220px] truncate px-2.5 py-1.5" title={v}>{v ?? <span className="text-text-tertiary">·</span>}</td>;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {open && <SplitHandle split={split} area={area} />}
          {/* The handle sets --summary-w (T39); before the area is measured, T27's width. */}
          {open && <RecordSummary key={open} recordKey={open} project={project} onClose={close} className="min-h-0 w-full @xl:w-[var(--summary-w,min(440px,48%))] @xl:shrink-0" />}
        </div>
      </div>
    </>
  );
}

"use client";

import type { ArchetypeId, DecodeProject, GraphNode } from "@arkiv-agent/decode";
// The purpose module has no database imports, so it is safe in the browser bundle.
import { archetypeLabel } from "@arkiv-agent/decode/purpose";
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { decodeText } from "../../lib/decode-names";
import type { DecodeProjectDetails, DecodeProjectPreview } from "../../lib/decode-overview";
import { formatCount, middle } from "../../lib/format";
import { type ProjectName, plainName } from "../../lib/project-name";
import { COLLAPSED_KEY, GROUP_PREVIEW, groupByDomain, isAllCollapsed, PICKER_MODE_KEY, type PickerMode, readCollapsed, readPickerMode, toggleCollapsed } from "../../lib/project-groups";
import { DatasetRecords } from "./dataset-records";
import { WriterGroups } from "./writer-groups";
import { ARCHETYPE_COLOR } from "./palette";
import { NetAnchor, useNetHref } from "../shell/network-context";
import { CopyButton } from "../ui/copy-button";
import { InferredEvidence, PreviouslyShownAs, ProjectNameText } from "../ui/project-name";

export const ARCHETYPE_LABEL = (id: ArchetypeId) => archetypeLabel(id);
const name = (p: Pick<DecodeProject, "label" | "isLabel">) => (p.isLabel ? p.label : middle(p.label));

type Names = ReadonlyMap<string, ProjectName>;

/**
 * A project's name in the picker (design/10 row 13): an inferred name in sans with `≈`, its `inferred`
 * tag from 400 px (the `≈` and the accessible name below); labels and wallets mono as before.
 */
function PickName({ n, fallback }: { n: ProjectName | undefined; fallback: string }) {
  if (!n || n.kind !== "inferred") return <span className="mono-sm min-w-0 flex-1 truncate">{n?.text ?? fallback}</span>;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1 text-[14px]" title={`${plainName(n)} · ${n.key}`}>
      <ProjectNameText n={n} className="min-w-0" />
      <span aria-hidden className="hidden shrink-0 caption rounded-sm border border-border-default px-1 text-text-tertiary min-[400px]:inline-flex">inferred</span>
    </span>
  );
}

/** One project in the picker: a click selects it on the map. 44 px tall below 400 px. */
function PickRow({ p, n, onSelect, showDomain }: { p: DecodeProjectPreview; n: ProjectName | undefined; onSelect: (id: string) => void; showDomain: boolean }) {
  return (
    <li>
      <button type="button" onClick={() => onSelect(p.id)} className="flex min-h-11 w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left hover:bg-raised min-[400px]:min-h-0">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ARCHETYPE_COLOR[p.purpose.archetype] }} aria-hidden />
        <PickName n={n} fallback={name(p)} />
        <span className="caption shrink-0 text-text-tertiary">{showDomain ? ARCHETYPE_LABEL(p.purpose.archetype) : `${formatCount(p.live)} live`}</span>
      </button>
    </li>
  );
}

const MODE_LABELS: Record<PickerMode, string> = { list: "List", domain: "By domain", writer: "By writer" };

function ModeToggle({ mode, onChange }: { mode: PickerMode; onChange: (m: PickerMode) => void }) {
  return (
    <div role="group" aria-label="Show projects as" className="flex shrink-0 overflow-hidden rounded-full border border-border-default bg-overlay caption">
      {(["list", "domain", "writer"] as const).map((m) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => onChange(m)}
          className={`min-h-11 px-3 py-1 min-[400px]:min-h-0 ${mode === m ? "bg-accent-fill text-on-accent" : "text-text-secondary hover:text-text-primary"}`}>
          {MODE_LABELS[m]}
        </button>
      ))}
    </div>
  );
}

function Overview({ projects, indexedBlock, names, onSelect }: { projects: DecodeProjectPreview[]; indexedBlock: number; names: Names; onSelect: (id: string) => void }) {
  const decoded = useMemo(() => projects.filter((p) => p.purpose.archetype !== "unclear"), [projects]);
  // The plain list on the server and the first paint, then the viewer's remembered choice.
  const [mode, setMode] = useState<PickerMode>("list");
  useEffect(() => { setMode(readPickerMode(() => localStorage.getItem(PICKER_MODE_KEY))); }, []);
  const choose = (m: PickerMode) => {
    setMode(m);
    try { localStorage.setItem(PICKER_MODE_KEY, m); } catch { /* private mode: the choice lasts for this page only */ }
  };
  // Within a domain, names (labels and inferred) by size, then wallets (design/10 Sorting).
  // Every project on the map, Unclear as the last group (A56); List and By writer keep to the decoded ones.
  const groups = useMemo(() => groupByDomain(projects, (p) => names.get(p.id)?.kind === "wallet"), [projects, names]);
  const total = groups.reduce((n, g) => n + g.projects.length, 0);
  const decodedById = useMemo(() => new Map(decoded.map((p) => [p.id, p])), [decoded]);
  const writerScope = useMemo(() => ({ projectIds: new Set(decodedById.keys()) }), [decodedById]);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // Folded domains (T41, A38): every domain open on the server and the first paint, then this session's.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => { setCollapsed(readCollapsed(() => sessionStorage.getItem(COLLAPSED_KEY))); }, []);
  const fold = (next: ReadonlySet<string>) => {
    setCollapsed(next);
    try { sessionStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next])); } catch { /* storage blocked: lasts for this page only */ }
  };
  const archetypes = groups.map((g) => g.archetype);
  const isAllFolded = isAllCollapsed(archetypes, collapsed);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold">Pick a project</h2>
        <ModeToggle mode={mode} onChange={choose} />
      </div>
      <p className="mt-1 text-text-secondary">
        {mode === "list" ? "Click a node, or start with one of the largest projects whose purpose could be read from its data."
          : mode === "domain" ? "Projects by domain, the biggest domain first. Unclear comes last: projects whose purpose couldn't be read from their data."
          : "Projects grouped by creator wallet and schema namespace."}
      </p>
      {mode === "list" ? (
        <ul className="mt-3 space-y-1">
          {decoded.slice(0, 14).map((p) => <PickRow key={p.id} p={p} n={names.get(p.id)} onSelect={onSelect} showDomain />)}
        </ul>
      ) : mode === "writer" ? (
        <WriterGroups indexedBlock={indexedBlock} scope={writerScope} noun="project" renderProject={({ id }) => (
          <PickRow key={id} p={decodedById.get(id)!} n={names.get(id)} onSelect={onSelect} showDomain />
        )} />
      ) : (
        <div className="mt-3" data-testid="picker-domains">
          {/* One control that flips: its label says what a click does. */}
          <div className="-mt-1 mb-2 flex justify-end">
            <button type="button" onClick={() => fold(isAllFolded ? new Set() : new Set(archetypes))}
              className="caption min-h-11 px-2 text-accent hover:underline min-[400px]:min-h-0 min-[400px]:py-1">
              {isAllFolded ? "Expand all" : "Collapse all"}
            </button>
          </div>
          {groups.map((g, i) => {
            const isOpen = open.has(g.archetype);
            const isFolded = collapsed.has(g.archetype);
            const headId = `domain-${g.archetype}`;
            const listId = `${headId}-list`;
            return (
              // A heading, not one more row (A32): no dot, its text at the rows' dot edge so the names sit
              // indented under it, quiet label type, and 24 px with a rule (12 + 1 + 12) between groups.
              <section key={g.archetype} aria-labelledby={headId} className={i > 0 ? "mt-3 border-t border-border-subtle pt-3" : undefined}>
                {/* A disclosure (A38): the chevron right after the name keeps the name at the dot edge and the count in
                    line with the rows' counts; a reader hears "AI agents and compute, 32 projects, collapsed". */}
                <h3 id={headId} className="label text-text-tertiary">
                  <button type="button" aria-expanded={!isFolded} aria-controls={listId} aria-labelledby={`${headId}-name ${headId}-count`}
                    onClick={() => fold(toggleCollapsed(collapsed, g.archetype))}
                    className="flex min-h-11 w-full items-center gap-1 rounded-sm px-2 text-left hover:text-text-secondary min-[400px]:min-h-0">
                    <span id={`${headId}-name`} className="min-w-0 truncate">{ARCHETYPE_LABEL(g.archetype)}<span className="sr-only">,</span></span>
                    <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform motion-reduce:transition-none ${isFolded ? "-rotate-90" : ""}`} />
                    <span id={`${headId}-count`} className="ml-auto shrink-0 pl-1 text-right tabular-nums" aria-label={`${g.projects.length} project${g.projects.length === 1 ? "" : "s"}`}>{formatCount(g.projects.length)}</span>
                  </button>
                </h3>
                <ul id={listId} hidden={isFolded} className="mt-2 space-y-1">
                  {(isOpen ? g.projects : g.projects.slice(0, GROUP_PREVIEW)).map((p) => <PickRow key={p.id} p={p} n={names.get(p.id)} onSelect={onSelect} showDomain={false} />)}
                </ul>
                {!isFolded && g.projects.length > GROUP_PREVIEW && (
                  <button type="button" aria-expanded={isOpen}
                    onClick={() => setOpen((prev) => { const next = new Set(prev); if (next.has(g.archetype)) next.delete(g.archetype); else next.add(g.archetype); return next; })}
                    className="caption mt-0.5 min-h-11 pl-6 pr-2 text-accent hover:underline min-[400px]:min-h-0 min-[400px]:py-1">
                    {isOpen ? "Show fewer" : `Show all ${formatCount(g.projects.length)}`}
                  </button>
                )}
              </section>
            );
          })}
          {/* The grand total (A56): every project on the map, the sum of the group counts; its number in line with theirs. */}
          {groups.length > 0 && (
            <p data-testid="picker-domains-total" className="label mt-3 flex items-center border-t border-border-default px-2 pt-3 text-text-secondary">
              <span>Total</span>
              <span className="sr-only">,</span>
              <span className="ml-auto shrink-0 pl-1 text-right tabular-nums">{formatCount(total)}<span className="sr-only">{total === 1 ? " project" : " projects"}</span></span>
            </p>
          )}
        </div>
      )}
    </>
  );
}

type PanelContext = { names: Names; nodes: ReadonlyMap<string, GraphNode>; stamp: string; onSelect: (id: string | null) => void; heightClass: string };

export function ProjectPanel({ projects, indexedBlock, names, nodes, stamp, project, datasetId, onCloseDataset, onSelect, heightClass }: PanelContext & { projects: DecodeProjectPreview[]; indexedBlock: number; project: DecodeProjectPreview | null; datasetId: string | null; onCloseDataset: () => void }) {
  if (!project) return <aside className={`${heightClass} overflow-y-auto rounded-md border border-border-subtle bg-surface p-5`}><Overview projects={projects} indexedBlock={indexedBlock} names={names} onSelect={onSelect} /></aside>;
  const dataset = datasetId === null ? undefined : nodes.get(datasetId);

  // A dataset was clicked on the map: the pane becomes its records, and the table takes the height.
  if (dataset?.kind === "dataset" && dataset.project === project.id) {
    const ownName = names.get(project.id);
    return (
      <aside className={`${heightClass} flex flex-col gap-3 rounded-md border border-border-subtle bg-surface p-5`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="caption truncate text-text-tertiary">{decodeText(names, project.id, name(project))}</p>
            <h2 className="mono-sm break-all text-[15px] font-semibold">{dataset.label}</h2>
          </div>
          <button type="button" onClick={onCloseDataset} className="caption shrink-0 rounded-full border border-border-default px-2.5 py-1 text-text-secondary hover:text-text-primary">← Project</button>
        </div>
        <DatasetRecords key={dataset.id} id={dataset.id} live={dataset.live} isSeeded={dataset.seeded === true} project={ownName?.kind === "inferred" ? plainName(ownName) : null} />
      </aside>
    );
  }
  return <ProjectDetailsPanel key={project.id} preview={project} nodes={nodes} names={names} stamp={stamp} onSelect={onSelect} heightClass={heightClass} />;
}

function ProjectDetailsPanel({ preview, names, nodes, stamp, onSelect, heightClass }: PanelContext & { preview: DecodeProjectPreview }) {
  const net = useNetHref();
  const [details, setDetails] = useState<DecodeProjectDetails | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const url = net(`/api/decode?project=${encodeURIComponent(preview.id)}`);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(url, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Project details unavailable");
        const value = await res.json() as DecodeProjectDetails;
        if (!controller.signal.aborted) setDetails(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setDetails((previous) => previous ?? "error");
      });
    return () => controller.abort();
  }, [url, stamp, attempt]);

  const ownName = names.get(preview.id);
  const heading = (
    <div className="flex items-start justify-between gap-2">
      {ownName?.kind === "inferred"
        ? <h2 className="min-w-0 text-[15px] font-semibold"><ProjectNameText n={ownName} tag="button" className="max-w-full" /></h2>
        : <h2 className="mono-sm min-w-0 break-all text-[15px] font-semibold">{name(preview)}</h2>}
      <button type="button" onClick={() => onSelect(null)} className="caption shrink-0 rounded-full border border-border-default px-2.5 py-1 text-text-secondary hover:text-text-primary">← Back</button>
    </div>
  );
  const panelClass = `${heightClass} space-y-5 overflow-y-auto rounded-md border border-border-subtle bg-surface p-5`;
  if (!details || details === "error") return (
    <aside className={panelClass}>
      {heading}
      <p role="status" className="text-text-secondary">{details === "error" ? "Project details could not load." : "Loading project details…"}</p>
      {details === "error" && <button type="button" className="text-accent hover:underline" onClick={() => { setDetails(null); setAttempt((n) => n + 1); }}>Retry</button>}
    </aside>
  );

  const { project, model, shapes, builders } = details;
  const own = new Set(project.datasets.map((d) => d.id));
  const labelOf = (id: string) => decodeText(names, id, id);
  const flagged = project.datasets.filter((d) => d.flags.length);
  const { purpose } = project;

  return (
    <aside className={panelClass} aria-live="polite">
      <div>
        {heading}
        <p className="caption mt-1 text-text-secondary">{formatCount(project.live)} live records · {project.datasets.length} dataset{project.datasets.length === 1 ? "" : "s"} · {project.writers} writer{project.writers === 1 ? "" : "s"}</p>
        {project.isLabel && <PreviouslyShownAs label={project.label} previous={project.previousInferred} className="mt-1" />}
        {project.isLabel && ownName?.kind !== "inferred" && <NetAnchor href={`/catalogue?q=${encodeURIComponent(project.label)}`} className="caption text-accent hover:underline">Open in the catalogue</NetAnchor>}
        {ownName?.kind === "inferred" && (
          // design/10 row 14: the wallet (or unreadable label, A34) one step away with copy, the evidence inline, the catalogue by key.
          <div className="mt-1 space-y-1">
            <p className="flex flex-wrap items-center gap-2 caption text-text-tertiary">
              <span className="font-mono">{middle(ownName.key)}</span><CopyButton value={ownName.key} label={project.isLabel ? "Copy label" : "Copy wallet address"} />
            </p>
            <p className="caption text-text-tertiary"><InferredEvidence n={ownName} isInline /></p>
            <NetAnchor href={`/catalogue?project=${encodeURIComponent(project.label)}`} className="caption text-accent hover:underline">Open in the catalogue</NetAnchor>
          </div>
        )}
      </div>

      <section>
        <h3 className="label text-text-tertiary">Appears to be</h3>
        <p className="mt-1 flex items-center gap-2 text-[15px] font-medium">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: ARCHETYPE_COLOR[purpose.archetype] }} aria-hidden />
          {ARCHETYPE_LABEL(purpose.archetype)}
          {purpose.archetype !== "unclear" && <span className="caption font-normal text-text-tertiary">{Math.round(purpose.confidence * 100)}% of the evidence{purpose.runnerUp ? `, then ${ARCHETYPE_LABEL(purpose.runnerUp).toLowerCase()}` : ""}</span>}
        </p>
        <p className="caption mt-1 text-text-secondary">{purpose.evidence.length ? <>Words in its names: {purpose.evidence.map((w) => <code key={w} className="mr-1 rounded-sm bg-raised px-1 font-mono">{w}</code>)}</> : "Its names gave no clue."}</p>
        <ul className="mt-2 space-y-0.5 text-text-secondary">{project.traits.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section>
        <h3 className="label text-text-tertiary">Data model</h3>
        {model.length === 0 ? <p className="mt-1 text-text-secondary">No links between its records.</p> : (
          <ul className="mt-1 space-y-1.5">
            {model.map((e) => {
              const to = e.to === null ? null : nodes.get(e.to);
              return (
                <li key={`${e.from}|${e.attr}|${e.to}`} className="mono-sm leading-5">
                  <NetAnchor href={`/catalogue/${e.from}`} className="hover:underline">{nodes.get(e.from)?.label ?? e.from}</NetAnchor>
                  <span className="text-text-tertiary">.{e.attr} → </span>
                  {to ? <NetAnchor href={`/catalogue/${e.to}`} className="hover:underline">{to.label}</NetAnchor> : <span className="text-danger">not in the catalogue</span>}
                  {to && !own.has(to.id) && <span className="caption text-info"> ({labelOf(to.project)})</span>}
                  {!own.has(e.from) && <span className="caption text-info"> (from {labelOf(nodes.get(e.from)?.project ?? "")})</span>}
                  <span className="caption block font-sans text-text-tertiary">{formatCount(e.count)} link{e.count === 1 ? "" : "s"}{e.broken ? <span className="text-danger">, {formatCount(e.broken)} broken</span> : ""}{e.isImplicit ? ", stored as text" : ""}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {(shapes.length > 0 || builders.length > 0) && (
        <section>
          <h3 className="label text-text-tertiary">In common with other projects</h3>
          <ul className="mt-1 space-y-1 text-text-secondary">
            {shapes.map((s) => <li key={s.fields.join()}>Same {s.fields.length}-attribute record shape as {s.projects.filter((p) => p !== project.id).map((p) => <button key={p} type="button" onClick={() => onSelect(p)} className="mono-sm mr-1 text-ai hover:underline">{labelOf(p)}</button>)}</li>)}
            {builders.map((b) => { const other = b.a === project.id ? b.b : b.a; return <li key={other}>Shares {b.wallets} wallet{b.wallets === 1 ? "" : "s"} with <button type="button" onClick={() => onSelect(other)} className="mono-sm text-info hover:underline">{labelOf(other)}</button></li>; })}
          </ul>
        </section>
      )}

      {flagged.length > 0 && (
        <section>
          <h3 className="label text-text-tertiary">Privacy flags</h3>
          <ul className="mt-1 space-y-1.5">
            {flagged.map((d) => (
              <li key={d.id}>
                <NetAnchor href={`/catalogue/${d.id}`} className="mono-sm hover:underline">{d.name}</NetAnchor>{d.isSealed && <span className="caption text-text-tertiary"> (payload encrypted)</span>}
                <span className="caption block text-text-secondary">{d.flags.map((f) => `${f.category}: ${f.fields.join(", ")}`).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}

"use client";

import { FolderTree, Search, Table2, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { formatCount } from "../../lib/format";
import { describeResults, type MapMatch, type MapSearchNode, searchMap } from "../../lib/map-search";

type Props = { nodes: readonly MapSearchNode[]; onChoose: (id: string, label: string) => void };

/** The matched part of a name, underlined in the accent colour (bold too, so it is not colour alone). */
function Highlight({ m }: { m: MapMatch }) {
  const [a, b] = m.at;
  if (a === b) return <>{m.label}</>;
  return <>{m.label.slice(0, a)}<mark className="bg-transparent font-semibold text-text-primary underline decoration-accent decoration-2 underline-offset-2">{m.label.slice(a, b)}</mark>{m.label.slice(b)}</>;
}

/**
 * Search on the decode map (T16, A18): type part of a project or dataset name, pick a result, and the
 * camera flies to it. A combobox with the ⌘K palette's dropdown and keys: arrows move, Enter chooses,
 * Esc clears. Results are grouped Projects / Datasets with counts.
 */
export function MapSearch({ nodes, onChoose }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [isOpen, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [said, setSaid] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchMap(nodes, query), [nodes, query]);
  const options = [...results.projects.map((m) => ({ m, kind: "project" as const })), ...results.datasets.map((m) => ({ m, kind: "dataset" as const }))];
  const hasQuery = query.trim() !== "";
  const isShown = isOpen && hasQuery;
  const optionId = (i: number) => `${id}-opt-${i}`;

  // Say how many matched once typing pauses, not on every key.
  useEffect(() => {
    if (!isShown) return;
    const t = setTimeout(() => setSaid(describeResults(results)), 500);
    return () => clearTimeout(t);
  }, [isShown, results]);

  useEffect(() => {
    if (!isShown) return;
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [isShown]);

  const choose = (i: number) => {
    const o = options[i];
    if (!o) return;
    setQuery(o.m.label);
    setOpen(false);
    setSaid(`Zoomed to ${o.m.label}.`);
    onChoose(o.m.id, o.m.label);
  };
  const clear = () => { setQuery(""); setOpen(false); setActive(0); setSaid(""); input.current?.focus(); };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = options.length;
    if (e.key === "ArrowDown") { e.preventDefault(); if (!isShown) setOpen(true); else if (n) setActive((a) => (a + 1) % n); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (n) setActive((a) => (a - 1 + n) % n); }
    else if (e.key === "Home" && isShown && n) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && isShown && n) { e.preventDefault(); setActive(n - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (isShown) choose(active); }
    else if (e.key === "Escape" && (hasQuery || isOpen)) {
      // Only the search clears: full screen stays until Esc is pressed again.
      e.preventDefault();
      e.stopPropagation();
      clear();
    }
  };

  const group = (title: string, Icon: typeof Search, list: MapMatch[], total: number, from: number) => list.length > 0 && (
    <li role="presentation">
      <div id={`${id}-${title}`} className="flex items-center gap-1.5 px-3 pb-1 pt-2 label text-text-tertiary" role="presentation">
        <Icon size={12} aria-hidden />{title}<span className="tabular-nums">{formatCount(total)}</span>
        {total > list.length && <span className="normal-case">· top {list.length}</span>}
      </div>
      <ul role="group" aria-labelledby={`${id}-${title}`}>
        {list.map((m, k) => {
          const i = from + k;
          return (
            <li key={m.id} id={optionId(i)} role="option" aria-selected={i === active}
              onMouseEnter={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(i)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-1.5 min-[400px]:min-h-9 ${i === active ? "bg-raised" : ""}`}>
              <span className="flex min-w-0 items-center gap-1 text-text-primary">
                {title === "Projects" && m.isInferred && <span aria-hidden className="text-text-tertiary">≈</span>}
                <span className="truncate"><Highlight m={m} /></span>
                {title === "Projects" && m.isInferred && <><span className="sr-only">, inferred name</span><span aria-hidden className="caption shrink-0 rounded-sm border border-border-default px-1 text-text-tertiary">inferred</span></>}
              </span>
              <span className="caption shrink-0 truncate text-text-tertiary">
                {title === "Projects" ? `${formatCount(m.datasets)} dataset${m.datasets === 1 ? "" : "s"}`
                  : m.isInferred ? <><span aria-hidden>≈ </span>{m.project}<span className="sr-only">, inferred name</span></> : m.project}
              </span>
            </li>
          );
        })}
      </ul>
    </li>
  );

  return (
    <div ref={wrap} className="relative w-full sm:w-[340px]">
      <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" aria-hidden />
      <input
        ref={input}
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        placeholder="Find a project or dataset on the map"
        aria-label="Find a project or dataset on the map"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isShown}
        aria-controls={`${id}-list`}
        aria-activedescendant={isShown && options.length ? optionId(active) : undefined}
        autoComplete="off"
        spellCheck={false}
        data-testid="map-search"
        className="h-11 w-full rounded-md border border-border-default bg-surface pl-8 pr-10 text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none min-[400px]:h-9"
      />
      {hasQuery && (
        <button type="button" onClick={clear} aria-label="Clear search"
          className="absolute right-0 top-0 flex size-11 items-center justify-center text-text-tertiary hover:text-text-primary min-[400px]:size-9">
          <X size={14} aria-hidden />
        </button>
      )}
      {isShown && (
        <ul id={`${id}-list`} role="listbox" aria-label="Matches on the map"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-[min(360px,60vh)] overflow-auto rounded-lg border border-border-default bg-overlay py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft">
          {options.length === 0 && <li role="presentation" className="px-3 py-3 text-text-tertiary">No match</li>}
          {group("Projects", FolderTree, results.projects, results.total.projects, 0)}
          {group("Datasets", Table2, results.datasets, results.total.datasets, results.projects.length)}
        </ul>
      )}
      <p aria-live="polite" className="sr-only" data-testid="map-search-announcer">{said}</p>
    </div>
  );
}

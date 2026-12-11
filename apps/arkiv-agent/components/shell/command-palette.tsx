"use client";

import { ArrowLeftRight, Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { CatalogueSearchRow } from "../../lib/catalogue";
import { labelSet, nameQuery, nameRank, projectName } from "../../lib/project-name";
import { ProjectNameText } from "../ui/project-name";
import { switchNetwork, useNetHref, useNetwork } from "./network-context";
import { THEME_COMMAND, THEME_OPTIONS, ThemeIcon, useTheme } from "./theme-context";

type Option = { key: string; run: () => void; label: ReactNode; isCommand: boolean };

/**
 * ⌘K: jump to a dataset by name, project or attribute, ask the text as a question, or switch network
 * (design/08: one "Switch to …" command per other network), or change theme (design/09). Without an index
 * only switching is offered.
 */
export function CommandPalette({ isLive }: { isLive: boolean }) {
  const router = useRouter();
  const net = useNetHref();
  const { id, networks } = useNetwork();
  const { theme, choose } = useTheme();
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [rows, setRows] = useState<CatalogueSearchRow[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    input.current?.focus();
    if (!isLive) return;
    const controller = new AbortController();
    void fetch(net("/api/catalogue?view=search"), { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ rows: CatalogueSearchRow[] }> : { rows: [] })
      .then(({ rows }) => { if (!controller.signal.aborted) setRows(rows); })
      .catch(() => { if (!controller.signal.aborted) setRows([]); });
    return () => controller.abort();
  }, [isOpen, isLive, net]);

  const named = useMemo(() => {
    const labels = labelSet(rows.map((r) => r.project));
    return rows.map((r) => ({ r, n: projectName(r.project, labels) }));
  }, [rows]);
  // Best first (design/10 Search): dataset name or project name, exact before prefix before substring, a
  // real label above the same inferred name, wallets and attribute-only hits last.
  const matches = useMemo(() => {
    const q = nameQuery(query);
    if (!q) return named.slice(0, 8);
    const own = (s: string) => (s === q ? 0 : s.startsWith(q) ? 2 : s.includes(q) ? 3 : null);
    const score = ({ r, n }: (typeof named)[number]) => {
      const all = [own(r.name.toLowerCase()), nameRank(n, q), r.fields.some((f) => f.toLowerCase().includes(q)) ? 5 : null].filter((x) => x !== null);
      return all.length ? Math.min(...all) : null;
    };
    return named.map((x) => ({ ...x, s: score(x) })).filter((x) => x.s !== null).sort((a, b) => a.s! - b.s!).slice(0, 8);
  }, [named, query]);

  const close = () => { setOpen(false); setQuery(""); };
  const text = query.trim();
  const options: Option[] = [
    ...matches.map(({ r, n }) => ({
      key: r.id, isCommand: false, run: () => { close(); router.push(net(`/catalogue/${r.id}`)); },
      label: <><span className="min-w-0 truncate font-mono text-[13px]">{r.name}</span><ProjectNameText n={n} tag="text" className="caption shrink-0 text-text-tertiary" /></>,
    })),
    // The last dataset option: send the text to Ask Arkiv as a question.
    ...(text && isLive ? [{
      key: "ask", isCommand: true, run: () => { close(); router.push(net(`/ask?q=${encodeURIComponent(text)}`)); },
      label: <><Sparkles size={14} className="shrink-0 text-ai" aria-hidden /><span className="truncate">Ask Arkiv: “{text}”</span></>,
    }] : []),
    ...networks.filter((n) => n.id !== id && (!text || `switch to ${n.name}`.toLowerCase().includes(text.toLowerCase()))).map((n) => ({
      key: `net-${n.id}`, isCommand: true, run: () => { close(); switchNetwork(n.id, n.name); },
      label: <><ArrowLeftRight size={14} className="shrink-0 text-text-secondary" aria-hidden /><span>Switch to {n.name}</span></>,
    })),
    // design/09 §3: one command per theme other than the current one.
    ...THEME_OPTIONS.filter((o) => o.id !== theme && (!text || THEME_COMMAND[o.id].toLowerCase().includes(text.toLowerCase()))).map((o) => ({
      key: `theme-${o.id}`, isCommand: true, run: () => { close(); choose(o.id); },
      label: <><span className="shrink-0 text-text-secondary"><ThemeIcon theme={o.id} size={14} /></span><span>{THEME_COMMAND[o.id]}</span></>,
    })),
  ];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search (⌘K)" className="hidden h-8 items-center gap-2 rounded-sm border border-border-default px-2.5 caption text-text-tertiary hover:text-text-primary md:flex">
        {/* The word goes below 1280 px so the top bar fits at 1024 px (QA T04); the label keeps it for screen readers. */}
        <Search size={14} aria-hidden /> <span className="hidden xl:inline">Search</span> <kbd className="font-sans">⌘K</kbd>
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-canvas/70 pt-[12vh]" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal aria-label="Search datasets and commands" className="w-full max-w-xl overflow-hidden rounded-lg border border-border-default bg-overlay shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft" onClick={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
                if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, options.length - 1));
                if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
                if (e.key === "Enter") options[active]?.run();
              }}
              placeholder="Search datasets, attributes, projects…"
              role="combobox"
              aria-expanded
              aria-controls="palette-results"
              className="w-full border-b border-border-subtle bg-transparent px-4 py-3 text-[16px] outline-none placeholder:text-text-tertiary"
            />
            <ul id="palette-results" role="listbox" className="max-h-80 overflow-auto py-1">
              {isLive && !matches.length && <li className="px-4 py-3 text-text-tertiary">No datasets match.</li>}
              {options.map((o, i) => (
                <li key={o.key} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={o.run}
                  className={`flex cursor-pointer items-center px-4 py-2 ${o.isCommand ? "gap-2" : "justify-between"} ${o.isCommand && (i === 0 || !options[i - 1]!.isCommand) ? "border-t border-border-subtle" : ""} ${i === active ? "bg-raised" : ""}`}>
                  {o.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

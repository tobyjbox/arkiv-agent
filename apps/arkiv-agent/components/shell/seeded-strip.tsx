"use client";

import { Info } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { financialsSeededNote, HOW_THIS_WORKS, insightsSeededCaption, isSummary, stripCopy } from "../../lib/summary-copy";
import { useNetwork } from "./network-context";

/**
 * design/11 §2 source strip: on a genesis-seeded network, every page that reads the index says what it
 * shows, in the summary's state (§5): "Summary view" (info) once built, "loading" and "isn't loaded
 * yet" (warn) before. Not dismissable; nothing on other networks.
 */
export function SeededStrip() {
  const { id, seed } = useNetwork();
  if (!isSummary(id)) return null;
  const copy = stripCopy(seed);
  return (
    <div className={`flex items-start gap-2 rounded-md px-3 py-2 caption ${copy.tone === "info" ? "tint-info" : "tint-warn"}`} data-testid="seeded-strip" data-state={seed?.state ?? "missing"}>
      <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
      <p className="min-w-0">
        <span className="hidden sm:inline"><span className="font-medium">{copy.title}</span> {copy.body}</span>
        <span className="sm:hidden">{copy.short}</span>
        {" "}<HowThisWorks />
      </p>
    </div>
  );
}

/** "How this works": a popover, not a page (design/11 §2). Opens on click; Escape or a click outside closes it. */
function HowThisWorks() {
  const [isOpen, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } }
      else if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [isOpen]);
  return (
    <span ref={box} className="relative inline-block">
      <button ref={button} type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className="font-medium underline underline-offset-2 hover:no-underline">How this works</button>
      {isOpen && (
        <span id={id} role="dialog" aria-label="How this works"
          className="absolute right-0 top-full z-30 mt-2 block w-[min(360px,calc(100vw-32px))] rounded-md border border-border-default bg-overlay p-4 text-left text-[13px] leading-5 text-text-secondary shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft sm:left-0 sm:right-auto">
          {HOW_THIS_WORKS.map((line) => <span key={line} className="mt-1 block first:mt-0">{line}</span>)}
        </span>
      )}
    </span>
  );
}

/** Insights on a summary network: one caption under the tile row, not on every tile (design/11 Insights). */
export function SeededCaption() {
  const { id, seed } = useNetwork();
  if (!isSummary(id)) return null;
  return <p className="caption text-text-secondary" data-testid="seeded-caption">{insightsSeededCaption(seed)}</p>;
}

/** Financials on a summary network: inline note at the top of observed spend, info tint (design/11 Financials). */
export function SeededFeesNote() {
  const { id, name, seed } = useNetwork();
  if (!isSummary(id)) return null;
  const note = financialsSeededNote(name, seed);
  return <p className="rounded-md px-4 py-2 caption tint-info" data-testid="seeded-fees-note"><span className="font-medium">{note.title}</span> {note.body}</p>;
}

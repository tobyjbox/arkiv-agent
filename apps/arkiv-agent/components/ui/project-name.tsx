"use client";

import type { PreviousInferred } from "@arkiv-agent/catalogue";
import { useEffect, useId, useRef, useState } from "react";
import { middle } from "../../lib/format";
import { agreementOf, confidenceOf, INFERRED_NOTE, type ProjectName, signalOf } from "../../lib/project-name";
import { NetAnchor, NetLink } from "../shell/network-context";

export type Inferred = Extract<ProjectName, { kind: "inferred" }>;

/**
 * A project's name as design/10 marks it. Labels as today; wallets mono; inferred names `≈ Name` with an
 * `inferred` tag: "button" opens the evidence (hover, focus, tap), "text" is the plain tag, "none" leaves
 * the ≈ alone. `isTagFromSm` drops the tag below sm (the ≈ and the accessible name stay).
 */
export function ProjectNameText({ n, tag = "none", isTagFromSm = false, className = "" }: {
  n: ProjectName; tag?: "button" | "text" | "none"; isTagFromSm?: boolean; className?: string;
}) {
  if (n.kind === "label") return <span className={className}>{n.text}</span>;
  if (n.kind === "wallet") return <span className={`font-mono text-[13px] ${className}`} title={n.key}>{n.text}</span>;
  const tagClass = isTagFromSm ? "hidden sm:inline-flex" : "inline-flex";
  return (
    <span className={`inline-flex min-w-0 items-center gap-1 ${className}`} title={`≈ ${n.text} (inferred) · ${n.key}`}>
      <span aria-hidden className="text-text-tertiary">≈</span>
      <span className="truncate">{n.text}</span>
      {n.suffix && <span className="shrink-0 font-mono text-[12px] text-text-tertiary"><span aria-hidden>· </span>{n.suffix}</span>}
      <span className="sr-only">, inferred name</span>
      {tag === "text" && <span aria-hidden className={`${tagClass} shrink-0 caption rounded-sm border border-border-default px-1 text-text-tertiary`}>inferred</span>}
      {tag === "button" && <InferredTag n={n} className={tagClass} />}
    </span>
  );
}

/**
 * A stored project row's inferred name (Insights, Financials; design/10 rows 6 and 8): the marked name links
 * to the catalogue filtered by the wallet, the tag from sm, the wallet line below at sm+ (in `title` below).
 */
export function InferredLinkCell({ n }: { n: Inferred }) {
  return (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-center gap-1">
        <NetAnchor href={`/catalogue?project=${encodeURIComponent(n.key)}`} className="min-w-0 hover:underline"><ProjectNameText n={n} /></NetAnchor>
        <InferredTag n={n} className="hidden sm:inline-flex" />
      </span>
      <span className="hidden caption font-mono text-text-tertiary sm:block">{middle(n.key)}</span>
    </span>
  );
}

/**
 * design/10 "When a real label appears later" (T37): once, under a labelled project's name, for 7 days
 * after its label replaced an inferred name. Plain text, no tag.
 */
export function PreviouslyShownAs({ label, previous, className = "" }: { label: string; previous?: PreviousInferred | undefined; className?: string }) {
  if (!previous || previous.until <= Date.now()) return null;
  return (
    <p className={`caption text-text-tertiary ${className}`}>
      Now labelled &apos;{label}&apos; by the project. Previously shown as <span aria-hidden>≈ </span>{previous.name} (inferred).
    </p>
  );
}

/** The evidence, as a tooltip body or inline under a heading (catalogue detail). */
export function InferredEvidence({ n, isInline = false }: { n: Inferred; isInline?: boolean }) {
  const i = n.evidence;
  return (
    <>
      {!isInline && <span className="block"><b className="font-medium text-text-primary">Inferred name</b>, {i.rawLabel ? "shown because the project's label isn't readable." : "not a label set by the project."}</span>}
      <span className="mt-1 block">
        From {signalOf(i)}: {i.examples.map((e, k) => <span key={e}>{k ? ", " : ""}<code className="font-mono text-text-secondary">{e}</code></span>)} ({agreementOf(i)}).
      </span>
      <span className="mt-1 block">Confidence: {confidenceOf(i)} · {i.rawLabel ? "Label" : "Wallet"} <code className="font-mono text-text-secondary">{middle(n.key)}</code></span>
      {i.sharedWith > 0 && (
        <NetLink href={`/catalogue?q=${encodeURIComponent(i.token)}`} className="relative z-10 mt-1 block text-accent hover:underline">
          Same name on {i.sharedWith} other {i.rawLabel ? "project" : "wallet"}{i.sharedWith === 1 ? "" : "s"}
        </NetLink>
      )}
      <span className="mt-1 block">{i.rawLabel ? INFERRED_NOTE.replace("the wallet", "the label") : INFERRED_NOTE}</span>
    </>
  );
}

/** The `inferred` tag as a button: hover, focus or tap opens the evidence; Esc closes it and keeps focus. */
export function InferredTag({ n, className }: { n: Inferred; className: string }) {
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const isOpen = at !== null;
  // Fixed to the viewport, clamped to a 16 px gutter: the catalogue table's scroll box would clip it.
  const open = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) setAt({ left: Math.max(16, Math.min(r.left, window.innerWidth - Math.min(320, window.innerWidth - 32) - 16)), top: r.bottom });
  };
  const setOpen = (isNext: boolean) => (isNext ? open() : setAt(null));
  const box = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } }
      else if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    // Fixed position doesn't follow a scroll (focus scrolls the tag into view): keep it under the tag.
    const onScroll = () => open();
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    document.addEventListener("scroll", onScroll, true);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); document.removeEventListener("scroll", onScroll, true); };
  }, [isOpen]);

  return (
    <span ref={box} className={`relative ${isOpen ? "z-40" : "z-10"} shrink-0 ${className}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button ref={button} type="button" aria-label="Inferred name: show evidence" aria-describedby={id} aria-expanded={isOpen}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} onFocus={() => setOpen(true)}
        onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
        className="caption rounded-sm border border-border-default px-1 text-text-tertiary hover:text-text-primary">
        inferred
      </button>
      <span id={id} role="tooltip" hidden={!isOpen} style={at ?? undefined}
        className={`fixed z-50 ${isOpen ? "block" : "hidden"} w-[min(320px,calc(100vw-32px))] rounded-md border border-border-default bg-overlay p-3 text-left text-[13px] font-normal leading-5 whitespace-normal text-text-tertiary shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft`}>
        <InferredEvidence n={n} />
      </span>
    </span>
  );
}

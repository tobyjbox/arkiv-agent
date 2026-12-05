"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type LoadingPage, loadingCopy, SLOW_AFTER_MS } from "../../lib/loading-copy";
import { useNetwork } from "./network-context";

const BAR = "relative overflow-hidden rounded-md bg-surface shimmer";

type Props = {
  page: LoadingPage;
  /** The page's real heading, shown as is so the header doesn't move when the page arrives; none draws a bar. */
  title?: string;
  /** The page's own container classes (padding and spacing), so the skeleton lines up with it. */
  frame: string;
  /** Ask's centred, larger header. */
  isHero?: boolean;
  /** The header has a caption line under the description (Insights, Financials, Ask). */
  hasCaption?: boolean;
  /** Extra classes for the loading line, e.g. the height of a description that wraps (Decode). */
  lineClass?: string;
  /** The page's shape between the header and its main block (tiles, filters). */
  children?: ReactNode;
  /** Height of the main block (table, chart, input). */
  block: string;
};

/**
 * A tab's loading state (T26, A27). The line in the description's place says what is loading and on
 * which network; a screen reader hears it once (role="status", filled after mount so it is
 * announced). Past 1.5 s the main block shows a progress sweep and says it is still working.
 */
export function PageLoading({ page, title, frame, isHero = false, hasCaption = false, lineClass = "", children, block }: Props) {
  const { name } = useNetwork();
  const { line, slow } = loadingCopy(page, name);
  const isSlow = useElapsed(SLOW_AFTER_MS);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const t = setTimeout(() => { if (status.current) status.current.textContent = `${line}.`; }, 100);
    return () => clearTimeout(t);
  }, [line]);
  const heading = isHero ? "text-[32px] leading-[40px] tracking-[-0.02em]" : "text-[28px] leading-[34px] tracking-[-0.015em]";
  return (
    <div className={frame} aria-busy="true" data-loading={page}>
      <header className={isHero ? "space-y-2 text-center" : "space-y-1"}>
        {title ? <h1 className={`${heading} font-semibold`}>{title}</h1> : <div className={`${BAR} h-[34px] w-64`} />}
        <p className={`text-text-secondary ${lineClass}`} aria-hidden>{line}…</p>
        {hasCaption && <div className={`${BAR} h-4 w-[min(420px,70%)] ${isHero ? "mx-auto" : ""}`} />}
        <p ref={status} role="status" className="sr-only" />
      </header>
      {children}
      <div className={`${BAR} ${block}`}>
        {isSlow && (
          <div className="fade-in absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-3">
            <div className="h-0.5 w-full overflow-hidden" aria-hidden><div className="progress-sweep h-full w-1/3 bg-accent" /></div>
            <p className="caption max-w-[min(480px,90%)] px-4 pt-6 text-center text-text-secondary" aria-hidden>{slow}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** True once `ms` have passed since mount. */
function useElapsed(ms: number): boolean {
  const [isPast, setIsPast] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setIsPast(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return isPast;
}

/** A skeleton bar. A component, not a class string: loading.tsx files are server components, and a
 * plain value imported from a client module reaches them as a client reference, not the string. */
export function Bar({ className }: { className: string }) {
  return <div className={`${BAR} ${className}`} />;
}

/** A row of stat tiles in a page's grid. */
export function Tiles({ count, grid, height }: { count: number; grid: string; height: string }) {
  return <div className={grid}>{Array.from({ length: count }, (_, i) => <div key={i} className={`${BAR} ${height}`} />)}</div>;
}

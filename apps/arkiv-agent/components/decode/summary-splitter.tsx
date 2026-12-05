"use client";

import { type CSSProperties, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { clampWidth, defaultWidth, HANDLE, layoutOf, type Limits, limitsFor, storageKey, widthAfterKey } from "../../lib/splitter";

type Split = { width: number; limits: Limits; isMeasured: boolean; preview: (w: number) => void; save: (w: number | null) => void };

/**
 * The record summary's width beside the records table (T39): measured from the records area, remembered
 * per layout in this browser, clamped so both sides stay usable. `style` sets `--summary-w` on the area.
 */
export function useSummarySplit(area: RefObject<HTMLDivElement | null>, isReady: boolean): Split & { style: CSSProperties } {
  const [container, setContainer] = useState(0);
  const [stored, setStored] = useState<number | null>(null);
  const layout = layoutOf(container);

  // Layout effects, so the width is set before the first paint of an opening summary (no jump).
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    setContainer(el.getBoundingClientRect().width);
    const seen = new ResizeObserver(([e]) => setContainer(e!.contentRect.width));
    seen.observe(el);
    return () => seen.disconnect();
    // The area renders once the records have loaded.
  }, [area, isReady]);
  const isMeasured = container > 0;
  useLayoutEffect(() => {
    if (!isMeasured) return;
    try {
      const v = Number(window.localStorage.getItem(storageKey(layout)));
      setStored(v > 0 ? v : null);
    } catch { setStored(null); }
  }, [layout, isMeasured]);

  const limits = limitsFor(container);
  const width = stored === null ? defaultWidth(container) : clampWidth(stored, limits);
  const save = (w: number | null) => {
    setStored(w);
    try {
      if (w === null) window.localStorage.removeItem(storageKey(layout));
      else window.localStorage.setItem(storageKey(layout), String(w));
    } catch { /* private mode: it just isn't remembered */ }
  };
  return { width, limits, isMeasured, preview: setStored, save, style: (isMeasured ? { "--summary-w": `${width}px` } : {}) as CSSProperties };
}

/**
 * The handle between the table and the summary: drag, double-click to reset, or the keys (arrows 16 px,
 * Shift 64 px, Home/End to the limits). Looks like the map/pane divider; hidden where the summary takes
 * the full width (below @xl). A 44 px hit area around the 12 px handle for touch.
 */
export function SplitHandle({ split, area }: { split: Split; area: RefObject<HTMLDivElement | null> }) {
  const right = useRef<number | null>(null);
  const end = () => {
    if (right.current === null) return;
    right.current = null;
    document.body.classList.remove("select-none", "cursor-col-resize");
    split.save(split.width);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a draggable divider between two panes, not a thematic break.
    <div role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Divider between the records and the summary. Drag it, or use the arrow keys."
      aria-valuenow={split.width} aria-valuemin={split.limits.min} aria-valuemax={split.limits.max} aria-valuetext={`Summary ${split.width} pixels wide`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        right.current = area.current?.getBoundingClientRect().right ?? null;
        // No text selection while dragging; the pointer capture keeps the map and table out of it.
        document.body.classList.add("select-none", "cursor-col-resize");
      }}
      onPointerMove={(e) => { if (right.current !== null) split.preview(clampWidth(right.current - e.clientX - HANDLE / 2, split.limits)); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onDoubleClick={() => split.save(null)}
      onKeyDown={(e) => {
        const w = widthAfterKey(e.key, e.shiftKey, split.width, split.limits);
        if (w === null) return;
        e.preventDefault();
        split.save(w);
      }}
      data-testid="summary-splitter"
      className="group relative hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center rounded-sm after:absolute after:inset-y-0 after:-inset-x-4 after:content-[''] @xl:flex">
      <span className="h-16 w-1 rounded-full bg-border-default group-hover:bg-accent group-focus-visible:bg-accent group-active:bg-accent motion-safe:transition-colors" aria-hidden />
    </div>
  );
}

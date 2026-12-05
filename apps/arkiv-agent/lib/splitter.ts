// The records table / record summary splitter (T39, A35): pure width rules, so drag and keys are tested
// apart from the DOM. Widths are the summary's, in px; the table takes the rest.

/** Neither side narrower than this. */
export const MIN_SIDE = 280;
/** The handle between them (also the gap). */
export const HANDLE = 12;
export const STEP = 16;
export const BIG_STEP = 64;

export type Limits = { min: number; max: number };

/** What the summary may be in a records area `container` px wide (max never below min). */
export const limitsFor = (container: number): Limits => ({ min: MIN_SIDE, max: Math.max(MIN_SIDE, container - HANDLE - MIN_SIDE) });

export const clampWidth = (w: number, l: Limits) => Math.round(Math.min(l.max, Math.max(l.min, w)));

/** Before the reader resizes it: as T27 had it, 440 px or 48% of the area, whichever is narrower. */
export const defaultWidth = (container: number) => clampWidth(Math.min(440, container * 0.48), limitsFor(container));

/**
 * The summary's width after a key on the handle, or null for other keys. The handle sits left of the
 * summary: ArrowLeft moves it left (summary wider), Home to the far left (widest), End to the right.
 */
export function widthAfterKey(key: string, isShift: boolean, w: number, l: Limits): number | null {
  const step = isShift ? BIG_STEP : STEP;
  switch (key) {
    case "ArrowLeft": return clampWidth(w + step, l);
    case "ArrowRight": return clampWidth(w - step, l);
    case "Home": return l.max;
    case "End": return l.min;
    default: return null;
  }
}

/** Remembered per layout: the bottom pane is wide, the side pane narrower (the area's width tells which). */
export const layoutOf = (container: number): "wide" | "narrow" => (container >= 960 ? "wide" : "narrow");
export const storageKey = (layout: "wide" | "narrow") => `arkiv-agent:record-summary-width:${layout}`;

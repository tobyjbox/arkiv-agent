// The network menu's box (design/08 §1 menu, check 9): 320 px wide under the chip, and below 640 px the
// viewport less a 16 px gutter each side. Shifted left only as far as it must to stay on screen (T06 Q4).

const GUTTER = 16;
const NARROW = 640;

export function menuBox(chipLeft: number, viewport: number): { width: number; left: number } {
  const width = viewport < NARROW ? viewport - 2 * GUTTER : 320;
  const left = Math.max(GUTTER - chipLeft, Math.min(0, viewport - GUTTER - chipLeft - width));
  return { width, left };
}

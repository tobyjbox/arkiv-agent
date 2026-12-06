/**
 * The Decode map's colour key (A44): which project colours are hidden. Hide all and Show all act on
 * the project colours only; the "Mostly broken links" line switch keeps its own state.
 */
export type KeyState = { isAnyShown: boolean; isAnyHidden: boolean };

export function keyState(off: ReadonlySet<string>, colours: readonly string[]): KeyState {
  const hidden = colours.filter((c) => off.has(c)).length;
  return { isAnyShown: hidden < colours.length, isAnyHidden: hidden > 0 };
}

/** Every project colour hidden; other switches (the broken-links line) unchanged. */
export const hideColours = (off: ReadonlySet<string>, colours: readonly string[]): ReadonlySet<string> => new Set([...off, ...colours]);

/** Every project colour shown; other switches unchanged. */
export const showColours = (off: ReadonlySet<string>, colours: readonly string[]): ReadonlySet<string> => {
  const next = new Set(off);
  for (const c of colours) next.delete(c);
  return next;
};

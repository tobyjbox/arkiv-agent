/**
 * "By domain" in the decode project picker (T18, A20): decoded projects grouped by their guessed
 * purpose. Pure, so the grouping is unit-tested apart from the panel.
 */

export type GroupableProject = { id: string; live: number; purpose: { archetype: string } };

export type DomainGroup<P extends GroupableProject> = {
  archetype: P["purpose"]["archetype"];
  projects: P[];
  /** Live records across the group's projects: what the groups are ordered by. */
  live: number;
};

/** Projects shown under a heading before "Show all N". */
export const GROUP_PREVIEW = 4;

/**
 * One group per domain, projects biggest first; groups ordered by their total live records, then by
 * how many projects, then A to Z. Projects whose purpose could not be read ("unclear") form the last
 * group whatever its size: it is not a domain (A56). `isWallet`: projects shown by a bare wallet go after every named one in their
 * group (design/10 Sorting: labels and inferred names by size, then wallets).
 */
export function groupByDomain<P extends GroupableProject>(projects: readonly P[], isWallet: (p: P) => boolean = () => false): DomainGroup<P>[] {
  const groups = new Map<string, DomainGroup<P>>();
  for (const p of projects) {
    const a = p.purpose.archetype;
    const g: DomainGroup<P> = groups.get(a) ?? { archetype: a, projects: [], live: 0 };
    g.projects.push(p);
    g.live += p.live;
    groups.set(a, g);
  }
  for (const g of groups.values()) g.projects.sort((x, y) => Number(isWallet(x)) - Number(isWallet(y)) || y.live - x.live || x.id.localeCompare(y.id));
  const isUnclear = (g: DomainGroup<P>) => Number(g.archetype === "unclear");
  return [...groups.values()].sort((x, y) => isUnclear(x) - isUnclear(y) || y.live - x.live || y.projects.length - x.projects.length || x.archetype.localeCompare(y.archetype));
}

export type PickerMode = "list" | "domain" | "writer";
export const PICKER_MODE_KEY = "arkiv-agent:decode-picker";

/** The viewer's last choice; the plain list when nothing (or something unknown) is stored. */
export function readPickerMode(get: () => string | null): PickerMode {
  try {
    const mode = get();
    return mode === "domain" || mode === "writer" ? mode : "list";
  } catch { return "list"; }
}

/** Domains the viewer folded in By domain (T41, A38): kept for the browser session, not across sessions. */
export const COLLAPSED_KEY = "arkiv-agent:decode-picker-collapsed";

/** The folded domains stored this session; none when nothing (or something unreadable) is stored. */
export function readCollapsed(get: () => string | null): ReadonlySet<string> {
  try {
    const v: unknown = JSON.parse(get() ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch { return new Set(); }
}

/** One domain folded or unfolded; a new set, the old one untouched. */
export function toggleCollapsed(collapsed: ReadonlySet<string>, archetype: string): ReadonlySet<string> {
  const next = new Set(collapsed);
  if (next.has(archetype)) next.delete(archetype); else next.add(archetype);
  return next;
}

/** Every shown domain folded: the one top control then reads "Expand all", otherwise "Collapse all". */
export function isAllCollapsed(archetypes: readonly string[], collapsed: ReadonlySet<string>): boolean {
  return archetypes.length > 0 && archetypes.every((a) => collapsed.has(a));
}

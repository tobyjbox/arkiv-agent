/**
 * Search on the decode map (T16, A18): a case-insensitive substring match on project names and
 * dataset names. Pure, so the matching is unit-tested apart from the 3D view.
 */
import { middle } from "./format";

/** `inferred`: a project whose `label` is an inferred name (design/10), shown and ranked as one. */
export type MapSearchNode = { id: string; kind: "project" | "dataset"; label: string; project: string; inferred?: boolean };

export type MapMatch = {
  id: string;
  label: string;
  /** Where the query sits in `label`, for highlighting: [start, end). */
  at: [number, number];
  /** For a dataset: its project's name. For a project: how many datasets it has. */
  project: string;
  datasets: number;
  /** The project named here (the match itself, or a dataset's parent) has an inferred name: mark it. */
  isInferred: boolean;
};

export type MapResults = { projects: MapMatch[]; datasets: MapMatch[]; total: { projects: number; datasets: number } };

/** Most results shown per group; the counts still say how many matched. */
export const MAP_SEARCH_LIMIT = 6;

const EMPTY: MapResults = { projects: [], datasets: [], total: { projects: 0, datasets: 0 } };

/** Project ids keep the original label or wallet after the attribution method. */
export const mapProjectKey = (id: string): string | undefined => /^(?:label|creator):([\s\S]*)$/.exec(id)?.[1];

/**
 * Projects match on their name; datasets on their own name or their project's name, so "canton" finds
 * the Canton project and every dataset under it. Earlier matches first (a name that starts with the query
 * before one that only contains it), an exact name before a prefix, a real label before the same inferred
 * name (design/10 Search), then shorter names, then A to Z. Full project keys and the picker’s short
 * wallets also match after visible names. A leading ≈ in the query is ignored.
 */
export function searchMap(nodes: readonly MapSearchNode[], query: string, limit = MAP_SEARCH_LIMIT): MapResults {
  const q = query.trim().replace(/^≈\s*/, "").toLowerCase();
  if (!q) return EMPTY;
  const hubs = new Map(nodes.filter((n) => n.kind === "project").map((n) => {
    const key = mapProjectKey(n.id)?.toLowerCase() ?? "";
    const keys = n.id.startsWith("creator:") ? [key, middle(key)] : [key];
    return [n.id, { label: n.label, inferred: !!n.inferred, keys }];
  }));
  const counts = new Map<string, number>();
  for (const n of nodes) if (n.kind === "dataset") counts.set(n.project, (counts.get(n.project) ?? 0) + 1);

  const hit = (n: MapSearchNode) => {
    const hub = hubs.get(n.project);
    const own = n.label.toLowerCase().indexOf(q);
    const parent = n.kind === "dataset" ? (hub?.label ?? "").toLowerCase().indexOf(q) : -1;
    if (own < 0 && parent < 0 && !hub?.keys.some((key) => key.includes(q))) return null;
    const position = own >= 0 ? own : parent >= 0 ? 1000 + parent : 2000;
    const isInferred = n.kind === "project" ? !!n.inferred : (hub?.inferred ?? false);
    return {
      // Position first; then exact over prefix, and a real label over an inferred name.
      rank: position * 4 + (own >= 0 && n.label.length === q.length ? 0 : 2) + (n.kind === "project" && n.inferred ? 1 : 0),
      match: {
        id: n.id, label: n.label, at: (own >= 0 ? [own, own + q.length] : [0, 0]) as [number, number],
        project: n.kind === "dataset" ? (hub?.label ?? n.project) : n.label,
        datasets: n.kind === "project" ? (counts.get(n.id) ?? 0) : 0,
        isInferred,
      },
    };
  };
  const group = (kind: MapSearchNode["kind"]) => nodes
    .filter((n) => n.kind === kind)
    .map(hit)
    .filter((h) => h !== null)
    .sort((a, b) => a.rank - b.rank || a.match.label.length - b.match.label.length || a.match.label.localeCompare(b.match.label));
  const projects = group("project");
  const datasets = group("dataset");
  return {
    projects: projects.slice(0, limit).map((h) => h.match),
    datasets: datasets.slice(0, limit).map((h) => h.match),
    total: { projects: projects.length, datasets: datasets.length },
  };
}

/** What the polite live region says about a result list. */
export function describeResults(r: MapResults): string {
  const { projects, datasets } = r.total;
  if (!projects && !datasets) return "No match.";
  const part = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  return `${part(projects, "project")}, ${part(datasets, "dataset")}.`;
}

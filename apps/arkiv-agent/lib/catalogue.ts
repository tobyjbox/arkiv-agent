import { activeNetwork } from "@arkiv-agent/db";
import { applyView, countBy, viewFromParams, writeAgeSeconds } from "./catalogue-filter";
import { catalogueQuery } from "./catalogue-service";
import type { CatalogueData, DatasetRow } from "./catalogue-queries";
import { compareNames, labelSet, projectName, type ProjectName } from "./project-name";

export type { CatalogueData, DatasetRow } from "./catalogue-queries";
export type CatalogueSearchRow = Pick<DatasetRow, "id" | "name"> & {
  project: Pick<DatasetRow["project"], "label" | "method" | "inferred">;
  fields: string[];
};
export type CataloguePageData = CatalogueData & {
  page: number; pages: number; total: number; hasDatasets: boolean;
  /** Load-generator datasets matching the other filters: what "Hide load generators" hides or shows (T02, A48). */
  loadGenerators: number;
  names: [string, ProjectName][];
  options: { project: [string, number][]; domain: [string, number][]; ownership: [string, number][]; content: [string, number][] };
};

const REFRESH_MS = 10_000;
const PAGE_SIZE = 50;
type Snapshot = { current?: { data: CatalogueData; at: number }; refreshing?: Promise<CatalogueData> };
const globalCache = globalThis as typeof globalThis & { arkivCatalogueSnapshots?: Map<ReturnType<typeof activeNetwork>, Snapshot> };
const cache = globalCache.arkivCatalogueSnapshots ??= new Map();

function getCatalogueData(): Promise<CatalogueData> {
  const network = activeNetwork();
  const snapshot = cache.get(network) ?? {};
  cache.set(network, snapshot);
  if (!snapshot.refreshing && (!snapshot.current || Date.now() - snapshot.current.at >= REFRESH_MS)) {
    snapshot.refreshing = catalogueQuery("catalogue").then((data) => {
      snapshot.current = { data, at: Date.now() };
      return data;
    }).finally(() => { delete snapshot.refreshing; });
    // Refreshes serve the last complete snapshot and retry after failures. A cold request awaits its refresh.
    if (snapshot.current) void snapshot.refreshing.catch(() => {});
  }
  return snapshot.current ? Promise.resolve(snapshot.current.data) : snapshot.refreshing!;
}

export { getCatalogueData };

export function catalogueSearch(data: CatalogueData): CatalogueSearchRow[] {
  return data.rows.filter((row) => !row.isLoadGenerator).map(({ id, name, project: { label, method, inferred }, fields }) => ({
    id, name,
    project: { label, method, ...(inferred ? { inferred } : {}) },
    fields: fields.map((field) => field.name),
  }));
}

export function cataloguePage(data: CatalogueData, params: URLSearchParams, now = Date.now()): CataloguePageData {
  const view = viewFromParams(params);
  const sync = data.summary.syncedAt ? Date.parse(data.summary.syncedAt) : now;
  const ageOf = (row: CatalogueData["rows"][number]) => writeAgeSeconds(row, data.summary.chainHead, Math.max(0, (now - sync) / 1000));
  const matched = applyView(data.rows, view, ageOf);
  const loadGenerators = applyView(data.rows, { ...view, showLoadGen: true }, ageOf).filter((row) => row.isLoadGenerator).length;
  const base = applyView(data.rows, { ...view, project: [], domain: [], ownership: [], content: [], freshness: null }, ageOf);
  const requested = Number(params.get("page") ?? "1");
  const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
  const rows = matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const labels = labelSet(data.rows.map((row) => row.project));
  const names = new Map(data.rows.map((row) => [row.project.label, projectName(row.project, labels)]));
  const nameOf = (name: string) => names.get(name) ?? projectName({ label: name, method: "creator" });
  const project = countBy(base, (row) => [row.project.label]).sort((a, b) => b[1] - a[1] || compareNames(nameOf(a[0]), nameOf(b[0])));
  const visibleNames = new Set([...project.map(([id]) => id), ...rows.map((row) => row.project.label), ...view.project]);
  return {
    summary: data.summary, rows, page, pages, total: matched.length, hasDatasets: data.rows.length > 0, loadGenerators,
    names: [...visibleNames].map((id) => [id, nameOf(id)]),
    options: { project, domain: countBy(base, (row) => [row.domain]), ownership: countBy(base, (row) => [row.ownership]), content: countBy(base, (row) => row.contentTypes) },
  };
}

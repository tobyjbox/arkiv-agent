import type { DecodeWriterGroup } from "./types.ts";

type WriterDataset = {
  id: string;
  project: string;
  schema: string | null;
  creators: Iterable<string>;
};

/** A dot-delimited Arkiv schema such as `battle-arena.scorecard` declares its namespace first. */
export function groupWriters(datasets: Iterable<WriterDataset>): DecodeWriterGroup[] {
  const groups = new Map<string, { writer: string; namespace: string | null; projects: Map<string, Set<string>> }>();
  for (const dataset of datasets) {
    const namespace = dataset.schema?.match(/^([a-z0-9][a-z0-9_-]*)\.[a-z0-9]/i)?.[1]?.toLowerCase() ?? null;
    for (const creator of dataset.creators) {
      const writer = creator.toLowerCase();
      const key = `${writer}:${namespace ?? ""}`;
      const group = groups.get(key) ?? { writer, namespace, projects: new Map<string, Set<string>>() };
      const projects = group.projects;
      const ids = projects.get(dataset.project) ?? new Set<string>();
      ids.add(dataset.id);
      projects.set(dataset.project, ids);
      groups.set(key, group);
    }
  }
  return [...groups.values()].map(({ writer, namespace, projects }) => ({
    writer,
    namespace,
    projects: [...projects].map(([id, datasets]) => ({ id, datasets: [...datasets] })),
  })).sort((a, b) => b.projects.length - a.projects.length || (a.namespace ?? "").localeCompare(b.namespace ?? "") || a.writer.localeCompare(b.writer));
}

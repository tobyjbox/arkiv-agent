import type { DecodeWriterGroup } from "@arkiv-agent/decode";

export type WriterScope = { projectIds?: ReadonlySet<string>; datasetIds?: ReadonlySet<string> };

export function selectWriterGroups(groups: readonly DecodeWriterGroup[], { projectIds, datasetIds }: WriterScope): DecodeWriterGroup[] {
  return groups.flatMap((group) => {
    const projects = group.projects.flatMap((project) => {
      if (projectIds && !projectIds.has(project.id)) return [];
      const datasets = datasetIds ? project.datasets.filter((id) => datasetIds.has(id)) : project.datasets;
      return datasets.length ? [{ ...project, datasets }] : [];
    });
    return projects.length ? [{ ...group, projects }] : [];
  }).sort((a, b) => b.projects.length - a.projects.length);
}

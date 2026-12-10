import type { Decode, DecodeDataset, DecodeProject, GraphLink, GraphNode, RefEdge, SharedBuilder, SharedShape } from "@arkiv-agent/decode";

export type DecodeProjectPreview = Pick<DecodeProject, "id" | "label" | "isLabel" | "inferred" | "live" | "refs"> & {
  purpose: Pick<DecodeProject["purpose"], "archetype">;
};

export type PrivacyRow = { projectId: string; dataset: Pick<DecodeDataset, "id" | "name" | "live" | "flags" | "isSealed"> };
export type DecodeOverview = Pick<Decode, "summary" | "nodes" | "links" | "conventions" | "sharedShapes"> & {
  projects: DecodeProjectPreview[];
  conventionCounts: { total: number; conflicts: number };
  privacy: PrivacyRow[];
  /** Genesis-seeded networks with a seed profile: whether links were traced on seeded data, and from a sample (design/11). */
  seeded?: { datasets: number; traced: boolean; sampledRefs: boolean };
};
export type DecodeVersion = { indexedBlock: number; stamp: string; revision: string };
export type DecodeSnapshot = DecodeVersion & { overview: DecodeOverview };
export type DecodeUpdate = DecodeVersion & { overview?: DecodeOverview };
export type DecodeProjectDetails = { project: DecodeProject; model: RefEdge[]; shapes: SharedShape[]; builders: SharedBuilder[] };

export function decodeOverview(decode: Decode): DecodeOverview {
  const privacy = decode.projects.flatMap((p) => p.datasets.filter((d) => d.flags.length).map((d) => ({ projectId: p.id, dataset: d })))
    .sort((a, b) => b.dataset.flags.length - a.dataset.flags.length || b.dataset.live - a.dataset.live)
    .slice(0, 20)
    .map(({ projectId, dataset: { id, name, live, flags, isSealed } }) => ({ projectId, dataset: { id, name, live, flags, isSealed } }));
  return {
    summary: decode.summary,
    nodes: decode.nodes,
    links: decode.links.filter((link) => link.kind !== "member"),
    projects: decode.projects.map(({ id, label, isLabel, inferred, live, refs, purpose }) => ({
      id, label, isLabel, ...(inferred && { inferred }), live, refs, purpose: { archetype: purpose.archetype },
    })),
    conventions: decode.conventions.slice(0, 16),
    conventionCounts: { total: decode.conventions.length, conflicts: decode.conventions.filter((c) => c.types.length > 1).length },
    sharedShapes: decode.sharedShapes.slice(0, 8),
    privacy,
    ...(decode.seeded && { seeded: { datasets: decode.seeded.datasets, traced: decode.seeded.traced, sampledRefs: decode.seeded.sampledRefs } }),
  };
}

/** Every dataset node's project is its membership edge; restore the original edge order. */
export function decodeLinks(nodes: readonly GraphNode[], links: readonly GraphLink[]): GraphLink[] {
  const members = nodes.flatMap((node): GraphLink[] => node.kind === "dataset"
    ? [{ source: node.project, target: node.id, kind: "member", count: 1, broken: 0 }] : []);
  return [...members, ...links];
}

export function decodeProjectDetails(decode: Decode, id: string): DecodeProjectDetails | null {
  const project = decode.projects.find((p) => p.id === id);
  if (!project) return null;
  const own = new Set(project.datasets.map((d) => d.id));
  return {
    project,
    model: decode.refEdges.filter((e) => own.has(e.from) || (e.to !== null && own.has(e.to))).slice(0, 14),
    shapes: decode.sharedShapes.filter((shape) => shape.projects.includes(id)),
    builders: decode.sharedBuilders.filter((b) => b.a === id || b.b === id),
  };
}

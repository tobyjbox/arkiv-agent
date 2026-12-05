import type { GraphNode } from "@arkiv-agent/decode";

const BLOCKS_PER_HOUR = 1_800;
const MAX_AGE = 7 * 24 * BLOCKS_PER_HOUR;
const DEPTH = 120;
const ATTRACTION = 0.065;
const AGE_RANGE = Math.log1p(MAX_AGE / BLOCKS_PER_HOUR);

type Recency = Pick<GraphNode, "kind" | "project" | "lastWriteBlock">;
type LayoutNode = { project?: string; z?: number; vz?: number };

/** +Z faces the default camera. The log curve gives recent writes more room and caps old ones. */
export function writeDepth(indexedBlock: number, lastWriteBlock: number): number {
  const age = Math.max(0, Math.min(MAX_AGE, indexedBlock - lastWriteBlock));
  return DEPTH * (1 - 2 * Math.log1p(age / BLOCKS_PER_HOUR) / AGE_RANGE);
}

/** A weak depth spring shared by each project and its datasets, leaving their link forces in place. */
export function createRecencyDepthForce() {
  let nodes: LayoutNode[] = [];
  let depths = new Map<string, number>();
  let placements: { node: LayoutNode; z: number }[] = [];

  const prepare = () => {
    placements = [];
    for (const node of nodes) {
      const z = depths.get(node.project ?? "");
      if (z !== undefined) placements.push({ node, z });
    }
  };

  const force = (alpha: number) => {
    const strength = alpha * ATTRACTION;
    for (const { node, z } of placements) node.vz = (node.vz ?? 0) + (z - (node.z ?? 0)) * strength;
  };
  force.initialize = (layoutNodes: LayoutNode[]) => {
    nodes = layoutNodes;
    prepare();
  };
  force.setTargets = (graphNodes: readonly Recency[], indexedBlock: number) => {
    depths = new Map();
    for (const node of graphNodes) {
      if (node.kind === "project" && node.lastWriteBlock !== undefined && node.lastWriteBlock > 0) {
        depths.set(node.project, writeDepth(indexedBlock, node.lastWriteBlock));
      }
    }
    prepare();
  };
  return force;
}

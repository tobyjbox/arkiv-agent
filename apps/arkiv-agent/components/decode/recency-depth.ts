import type { GraphNode } from "@arkiv-agent/decode";

// Depth on the Decode map by write recency (T42, A39), stretched to the map's width (T11, A43): the most
// recently written project nearest the camera, the oldest furthest away, spread evenly by rank so the map
// reads as a volume, not a plane.

/** Depth half-range as a share of the layout's width (root mean square of x and y). */
const DEPTH_SHARE = 0.85;
/** Before the layout has spread out, depth still gets this much room. */
const DEPTH_MIN = 120;
const ATTRACTION = 0.065;

type Recency = Pick<GraphNode, "kind" | "project" | "lastWriteBlock" | "seeded">;
type LayoutNode = { project?: string; x?: number; y?: number; z?: number; vz?: number };

/**
 * Each project with a known last write to a place in [-1, 1]: +1 the most recent (nearest the default
 * camera, which looks down -Z), -1 the oldest. By rank, not by age, so a long tail of old projects spreads
 * out instead of piling on one plane; equal ages are ordered by id, so they spread too and stay put.
 */
export function depthByRecency(graphNodes: readonly Recency[], indexedBlock: number): Map<string, number> {
  const projects = graphNodes
    .filter((n) => n.kind === "project" && (n.seeded || (n.lastWriteBlock !== undefined && n.lastWriteBlock > 0)))
    // Seeded projects (design/11) were placed at genesis: the oldest depth, behind every written one.
    .map((n) => ({ project: n.project, age: n.seeded ? indexedBlock + 1 : Math.max(0, indexedBlock - n.lastWriteBlock!) }))
    .sort((a, b) => a.age - b.age || (a.project < b.project ? -1 : a.project > b.project ? 1 : 0));
  const last = projects.length - 1;
  return new Map(projects.map((p, i) => [p.project, last > 0 ? 1 - (2 * i) / last : 0]));
}

/** The depth half-range for a layout this wide: `DEPTH_SHARE` of its xy spread, at least `DEPTH_MIN`. */
export function depthRange(nodes: readonly LayoutNode[]): number {
  if (!nodes.length) return DEPTH_MIN;
  const rms = Math.sqrt(nodes.reduce((s, n) => s + (n.x ?? 0) ** 2 + (n.y ?? 0) ** 2, 0) / nodes.length);
  return Math.max(DEPTH_MIN, DEPTH_SHARE * rms);
}

/** A weak depth spring shared by each project and its datasets, leaving their link forces in place. */
export function createRecencyDepthForce() {
  let nodes: LayoutNode[] = [];
  let places = new Map<string, number>();
  let placements: { node: LayoutNode; place: number }[] = [];

  const prepare = () => {
    placements = [];
    for (const node of nodes) {
      const place = places.get(node.project ?? "");
      if (place !== undefined) placements.push({ node, place });
    }
  };

  const force = (alpha: number) => {
    const strength = alpha * ATTRACTION;
    // The range follows the layout as it spreads, so depth keeps pace with width on any map size.
    const range = depthRange(placements.map((p) => p.node));
    for (const { node, place } of placements) node.vz = (node.vz ?? 0) + (place * range - (node.z ?? 0)) * strength;
  };
  force.initialize = (layoutNodes: LayoutNode[]) => {
    nodes = layoutNodes;
    prepare();
  };
  force.setTargets = (graphNodes: readonly Recency[], indexedBlock: number) => {
    places = depthByRecency(graphNodes, indexedBlock);
    prepare();
  };
  return force;
}

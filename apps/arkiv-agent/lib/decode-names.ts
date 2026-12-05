// Project Name Inferred on Arkiv-Decode (T34, design/10): one map from project id to how the project is
// named, built with the same rule as the catalogue (lib/project-name), so the picker, pane, map, search
// and patterns mark a guessed name the same way. Identity stays the project id (`creator:<wallet>`).
import type { Attribution } from "@arkiv-agent/catalogue";
import type { DecodeProject, GraphNode } from "@arkiv-agent/decode";
import { type ProjectName, plainName, projectName } from "./project-name";

type Named = Pick<DecodeProject, "id" | "label" | "isLabel" | "inferred">;

/** How one Decode project is named; `labels` (lowercase real labels) gives a clashing guess a wallet suffix. */
export const decodeName = (p: Named, labels: ReadonlySet<string>): ProjectName =>
  projectName({ method: p.isLabel ? "label" : "creator", label: p.label, inferred: p.inferred } as Attribution, labels);

export function decodeNames(projects: readonly Named[]): Map<string, ProjectName> {
  const labels = new Set(projects.filter((p) => p.isLabel).map((p) => p.label.toLowerCase()));
  return new Map(projects.map((p) => [p.id, decodeName(p, labels)]));
}

/**
 * The map's nodes with inferred names: a project hub's label becomes the name and carries `inferred`, so the
 * 3D labels, tooltips and map search mark it. No wallet suffix on the map, even on a clash (A37): the wallet
 * stays in the project pane and its evidence. Others are unchanged.
 */
export function namedNodes(nodes: readonly GraphNode[], names: ReadonlyMap<string, ProjectName>): GraphNode[] {
  return nodes.map((n) => {
    const name = n.kind === "project" ? names.get(n.id) : undefined;
    return name?.kind === "inferred" ? { ...n, label: name.text, inferred: true } : n;
  });
}

/** A project id as text only (patterns, data model mentions): `≈ Lookout` for a guess, the label or short wallet otherwise. */
export const decodeText = (names: ReadonlyMap<string, ProjectName>, id: string, fallback: string): string => {
  const n = names.get(id);
  return n ? plainName(n, true) : fallback;
};

type Kept = Pick<DecodeProject, "id" | "refs" | "datasets">;

/**
 * The projects the map shows by default (A34 Part A): any with a name (a label, or an inferred name shown
 * as one), or with record links; a bare wallet that links to nothing only when "Unlabelled wallets" is on.
 */
export function mapProjects(projects: readonly Kept[], linked: ReadonlySet<string>, names: ReadonlyMap<string, ProjectName>, showWallets: boolean): Set<string> {
  const isNamed = (p: Kept) => { const k = names.get(p.id)?.kind; return k !== undefined && k !== "wallet"; };
  return new Set(projects.filter((p) => showWallets || isNamed(p) || p.refs > 0 || p.datasets.some((d) => linked.has(d.id))).map((p) => p.id));
}

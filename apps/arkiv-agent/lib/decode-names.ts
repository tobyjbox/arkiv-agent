// Project Name Inferred on Arkiv-Decode (T34, design/10): the picker, pane and patterns share the
// catalogue's naming rule. The universe map has its own fallback text (A40). Project ids stay stable.
import type { Attribution } from "@arkiv-agent/catalogue";
import { isReadableLabel } from "@arkiv-agent/catalogue/infer-name";
import type { DecodeProject, GraphNode } from "@arkiv-agent/decode";
import { middle } from "./format";
import { mapProjectKey } from "./map-search";
import { type ProjectName, plainName, projectName } from "./project-name";

type Named = Pick<DecodeProject, "id" | "label" | "isLabel" | "inferred">;

/** How one Decode project is named; `labels` (lowercase real labels) gives a clashing guess a wallet suffix. */
export const decodeName = (p: Named, labels: ReadonlySet<string>): ProjectName =>
  projectName({ method: p.isLabel ? "label" : "creator", label: p.label, inferred: p.inferred } as Attribution, labels);

export function decodeNames(projects: readonly Named[]): Map<string, ProjectName> {
  const labels = new Set(projects.filter((p) => p.isLabel).map((p) => p.label.toLowerCase()));
  return new Map(projects.map((p) => [p.id, decodeName(p, labels)]));
}

/** Map hubs alone can use a weak guess. All guesses keep the ≈ and omit the wallet suffix (A37, A40). */
export function namedNodes(nodes: readonly GraphNode[], projects: readonly Named[]): GraphNode[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return nodes.map((node) => {
    if (node.kind !== "project") return node;
    const project = byId.get(node.id);
    const label = project?.label ?? mapProjectKey(node.id) ?? node.label;
    const isLabel = project?.isLabel ?? !node.id.startsWith("creator:");
    if (isLabel && isReadableLabel(label)) return label === node.label ? node : { ...node, label };
    const guess = project?.inferred?.name.trim();
    if (guess && isReadableLabel(guess)) return { ...node, label: guess, inferred: true };
    const key = label.trim();
    // A short 0x-prefixed hex key can be just eight or nine characters and must still be shortened.
    return { ...node, label: middle(key, key.length <= 9 ? 3 : 4) };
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

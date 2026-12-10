import type { Dataset } from "@arkiv-agent/catalogue";
import { type AnyArkivClient, type ArkivClient, createArkivClient, createSdk08Client } from "@arkiv-agent/core";
import type { NetworkId } from "./network";
import { dataExplorerQuery } from "./network-links";
import { plainName, projectName } from "./project-name";

/** What the Ask screen needs about the chosen dataset: names, and table columns in schema order. */
export type DatasetBrief = { id: string; name: string; project: string; liveCount: number; columns: { name: string; type: string; indexed?: false }[] };

/** `labels`: real labels on the network (lowercase), so an inferred name that clashes gets its wallet suffix. */
export function brief(d: Dataset, labels: ReadonlySet<string> = new Set()): DatasetBrief {
  const n = projectName(d.project, labels);
  const skip = new Set([d.project.labelAttr, d.discriminator?.name]);
  return {
    id: d.id, name: d.name, liveCount: d.liveCount,
    // design/10 row 10: an inferred project is shown `≈ Lookout`; a wallet as before.
    project: n.kind === "inferred" ? plainName(n, true) : d.project.method === "label" ? d.project.label : `${d.project.label.slice(0, 8)}…${d.project.label.slice(-4)}`,
    columns: d.schema.filter((f) => !skip.has(f.name) && !f.name.includes("*")).map(({ name, type, indexed }) => ({ name, type, ...(indexed === false && { indexed }) })),
  };
}

/** Arkiv's Data Explorer runs the same query string from `?q=` (checked 2026-10-28); null where it has no such network. */
export const explorerUrl = (network: NetworkId, query: string) => dataExplorerQuery(network, query);

/**
 * Public, read-only client for an SDK 0.8 network (Tiramisu, Sorbet; no wallet, so Ask can only read),
 * one per read so its timeout can abort it. One retry: a person is waiting, and the indexer shares the RPC budget.
 */
export const arkiv = (network: NetworkId) => (signal: AbortSignal, onResponse: (response: Response) => void): ArkivClient =>
  createSdk08Client(network, { signal, retryCount: 1, onResponse });

/** The same for Rabdi (SDK 1.0 client; its access key stays inside core's transport). */
export const arkivRabdi = (signal: AbortSignal, onResponse: (response: Response) => void): AnyArkivClient =>
  createArkivClient("rabdi", { signal, retryCount: 1, onResponse });

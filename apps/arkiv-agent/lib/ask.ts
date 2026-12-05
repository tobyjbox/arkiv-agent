import { type AskContext, type AskPlan, exampleQuestions } from "@arkiv-agent/ask";
import { type Dataset, findValues, loadCatalogue } from "@arkiv-agent/catalogue";
import { type AnyArkivClient, type ArkivClient, createArkivClient } from "@arkiv-agent/core";
import { activeNetwork } from "@arkiv-agent/db";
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

export function askContext(scope: string | null = null, previous: AskPlan | null = null): AskContext {
  const { datasets, summary } = loadCatalogue();
  // The rules look values up in the whole index, not just the catalogue's three examples per field.
  return { datasets, head: summary.indexedBlock, now: Date.now(), scope, previous, lookup: findValues };
}

const EXAMPLES_TTL_MS = 10 * 60_000;
/** Per network: each has its own catalogue. */
const examplesByNetwork = new Map<NetworkId, { at: number; value: string[] }>();

/**
 * "Try asking" questions, each checked against the index so it returns results. Checking reads the
 * index the way the API does, which takes a moment, so they are kept for ten minutes.
 */
export function askExamples(ctx: AskContext): string[] {
  const network = activeNetwork();
  let examples = examplesByNetwork.get(network);
  if (!examples || Date.now() - examples.at > EXAMPLES_TTL_MS) {
    const { membersById } = loadCatalogue();
    examples = { at: Date.now(), value: exampleQuestions(ctx, (id) => membersById.get(id) ?? []) };
    examplesByNetwork.set(network, examples);
  }
  return examples.value;
}

/** Arkiv's Data Explorer runs the same query string from `?q=` (checked 2026-10-28); null where it has no such network. */
export const explorerUrl = (network: NetworkId, query: string) => dataExplorerQuery(network, query);

/**
 * Public, read-only client (no wallet, so Ask can only read), one per read so its timeout can
 * abort it. One retry: a person is waiting, and the indexer shares the RPC budget.
 */
export const arkiv = (signal: AbortSignal, onResponse: (response: Response) => void): ArkivClient =>
  createArkivClient("tiramisu", { signal, retryCount: 1, onResponse });

/** The same for Rabdi (SDK 1.0 client; its access key stays inside core's transport). */
export const arkivRabdi = (signal: AbortSignal, onResponse: (response: Response) => void): AnyArkivClient =>
  createArkivClient("rabdi", { signal, retryCount: 1, onResponse });

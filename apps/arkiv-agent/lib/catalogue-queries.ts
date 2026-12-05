import { type AskContext, type AskPlan, exampleQuestions, interpretQuestion } from "@arkiv-agent/ask";
import { activeNetwork } from "@arkiv-agent/db";
import { type ArchetypeId, getDecode, projectId } from "@arkiv-agent/decode";
import { type CatalogueSummary, type Dataset, findValues, getDataset, getOrCreateDescription, liveRecords, loadCatalogue, readDescriptions, recentRecords, schemaHash } from "@arkiv-agent/catalogue";

/** List rows omit schema examples, which belong to dataset detail. */
export type DatasetRow = Omit<Dataset, "schema"> & { fields: { name: string; type: Dataset["schema"][number]["type"] }[]; description: string | null; domain: ArchetypeId };
export type CatalogueData = { summary: CatalogueSummary; rows: DatasetRow[] };

function catalogue(): CatalogueData {
  const { summary, datasets } = loadCatalogue({ refreshNow: true });
  const described = readDescriptions();
  const domains = new Map(getDecode()?.projects.map((project) => [project.id, project.purpose.archetype]));
  return {
    summary,
    rows: datasets.map(({ schema, ...d }) => {
      const desc = described.get(d.id);
      const description = desc && desc.schemaHash === schemaHash({ id: d.id, schema }) ? desc.summary : null;
      return { ...d, domain: domains.get(projectId(d)) ?? "unclear", description, fields: schema.map(({ name, type }) => ({ name, type })) };
    }),
  };
}

function dataset(id: string, records?: { limit: number; offset: number }) {
  const detail = getDataset(id);
  if (!detail) return null;
  if (records) return liveRecords(id, records.limit, records.offset);
  return { ...detail, records: recentRecords(id) };
}

function datasetPage(id: string) {
  const detail = getDataset(id);
  if (!detail) return null;
  const labels = loadCatalogue().datasets.filter((d) => d.project.method === "label").map((d) => d.project.label.toLowerCase());
  return { ...detail, records: recentRecords(id), labels };
}

function askContext(scope: string | null = null, previous: AskPlan | null = null): AskContext {
  const { datasets, summary } = loadCatalogue();
  return { datasets, head: summary.indexedBlock, now: Date.now(), scope, previous, lookup: findValues };
}

const examplesByNetwork = new Map<ReturnType<typeof activeNetwork>, { at: number; value: string[] }>();
function examples(ctx: AskContext) {
  const network = activeNetwork();
  let entry = examplesByNetwork.get(network);
  if (!entry || Date.now() - entry.at > 600_000) {
    const { membersById } = loadCatalogue();
    entry = { at: Date.now(), value: exampleQuestions(ctx, (id) => membersById.get(id) ?? []) };
    examplesByNetwork.set(network, entry);
  }
  return entry.value;
}

function askPage(scope: string | undefined, limit: number) {
  const ctx = askContext();
  return {
    top: ctx.datasets.filter((d) => !d.isLoadGenerator).sort((a, b) => b.liveCount - a.liveCount).slice(0, limit),
    scoped: ctx.datasets.find((d) => d.id === scope),
    labels: ctx.datasets.filter((d) => d.project.method === "label").map((d) => d.project.label.toLowerCase()),
    examples: examples(ctx),
  };
}

async function ask(question: string, scope: string | null, previous: AskPlan | null) {
  const ctx = askContext(scope, previous);
  const result = await interpretQuestion(question, ctx);
  if (!result.ok) return { result, examples: examples(ctx).slice(0, 2), dataset: null, labels: [] };
  const id = result.plan.datasetId;
  return {
    result, examples: [], dataset: ctx.datasets.find((d) => d.id === id) ?? null,
    labels: ctx.datasets.filter((d) => d.project.method === "label").map((d) => d.project.label.toLowerCase()),
  };
}

export const queries = {
  catalogue, dataset, datasetPage, ask, askPage,
  datasetForAsk: (id: string) => loadCatalogue().datasets.find((d) => d.id === id),
  description: (id: string, allowNew: boolean) => getOrCreateDescription(id, undefined, { allowNew }),
};

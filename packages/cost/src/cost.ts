import { countTxFees, createsByWalletInWindows, readAggregate, readCursor, readTxFees, type TxFeeRow, updatesByWalletInWindows } from "@arkiv-agent/db";
import { type InferredName, type ProjectContact, inferredNamesByWallet, loadGeneratorOwners, projectContactsByProject, projectsByWallet } from "@arkiv-agent/projects";
import { type FeeModel, type FeeRow, fitFeeModel, GLM_PER_WEI } from "./model.ts";

const BLOCKS_PER_DAY = 43_200;
/** Spend periods the pages show, in days: Insights uses 7, 30 and 90; Financials all of them. 0 is all time. */
export const SPEND_DAYS = [1, 7, 30, 90, 0] as const;
export type SpendDays = (typeof SPEND_DAYS)[number];
/** The Financials scatter draws at most this many receipts, evenly picked. */
const MAX_POINTS = 2_000;

type Fit = { rows: FeeRow[]; model: FeeModel | null; fittedAt: string };

/** Sampled receipts (TxFee) and the model fitted on them. */
function fit(): Fit {
  let raw: TxFeeRow[] = [];
  try {
    raw = readTxFees(); // fixed order: the hold-out takes every fifth row
  } catch {
    // Table not migrated yet: `pnpm index` applies migrations.
  }
  const rows = raw.map((r) => ({
    creates: r.creates, updates: r.updates, calldataBytes: r.calldataBytes, payloadBytes: r.payloadBytes,
    lifetimeBlocks: r.lifetimeBlocks, gasUsed: Number(r.gasUsed), gasPrice: Number(r.gasPriceWei) * GLM_PER_WEI, fee: Number(r.feeWei) * GLM_PER_WEI,
  }));
  return { rows, model: fitFeeModel(rows), fittedAt: new Date().toISOString() };
}

/** `compute()`'s last result while `count()` stays the same; computed again when it changes. */
export function whenChanged<T>(count: () => number, compute: () => T): () => T {
  let last: { n: number; value: T } | null = null;
  return () => {
    const n = count();
    if (!last || last.n !== n) last = { n, value: compute() };
    return last.value;
  };
}

const countReceipts = () => {
  try {
    return countTxFees();
  } catch {
    return 0; // table not migrated yet
  }
};
/** The fee model, refitted only when `pnpm fees` has added receipts. */
const currentFit = whenChanged(countReceipts, fit);

/** What the Financials page shows about the fee model: the model, and up to 2,000 receipts for its scatter. */
export type FeeSummary = {
  model: FeeModel | null; fittedAt: string; receipts: number;
  points: { calldataBytes: number; gasUsed: number }[]; maxCalldataBytes: number; maxGasUsed: number;
};

function summarize({ rows, model, fittedAt }: Fit): FeeSummary {
  const step = Math.max(1, Math.ceil(rows.length / MAX_POINTS));
  return {
    model, fittedAt, receipts: rows.length,
    points: rows.filter((_, i) => i % step === 0).map((r) => ({ calldataBytes: r.calldataBytes, gasUsed: r.gasUsed })),
    maxCalldataBytes: Math.max(1, ...rows.map((r) => r.calldataBytes)), maxGasUsed: Math.max(1, ...rows.map((r) => r.gasUsed)),
  };
}

/** `inferred`: a wallet project's inferred name (design/10), stored for display; `project` stays the wallet. */
export type ProjectSpend = { project: string; isLabel: boolean; writes: number; glm: number; perWrite: number; inferred?: InferredName; contact?: ProjectContact };
export type Spend = { days: number; writes: number; glm: number; low: number; high: number; projects: ProjectSpend[]; receipts: number };

type Activity = { creates: { w: string; n: number; bytes: number }[]; updates: { w: string; n: number }[]; load: ReadonlySet<string>; projectOf: Map<string, string>; inferredOf: ReadonlyMap<string, InferredName> };

/**
 * Estimated GLM spent per project over `days`: each create priced by the model from its payload size,
 * each update at the median observed fee per update. An estimate, so it carries the model's range.
 */
function estimate({ rows, model }: Fit, days: number, includeLoad: boolean, { creates, updates, load, projectOf, inferredOf }: Activity): Spend | null {
  if (!model) return null;
  const perUpdate = median(rows.filter((r) => r.creates === 0 && r.updates > 0).map((r) => r.fee / r.updates)) ?? perCreateBase(model);
  const byProject = new Map<string, ProjectSpend>();
  const add = (w: string, writes: number, glm: number) => {
    if (!includeLoad && load.has(w)) return;
    const p = projectOf.get(w) ?? w;
    const inferred = inferredOf.get(projectOf.has(w) ? `label:${p}` : w);
    const s = byProject.get(p) ?? { project: p, isLabel: projectOf.has(w), writes: 0, glm: 0, perWrite: 0, ...(inferred ? { inferred } : {}) };
    s.writes += writes;
    s.glm += glm;
    byProject.set(p, s);
  };
  const { gas, calldata, gasPrice } = model;
  for (const c of creates) add(c.w, c.n, (c.n * (gas.intercept + gas.slope * calldata.intercept) + gas.slope * calldata.slope * c.bytes) * gasPrice);
  for (const u of updates) add(u.w, u.n, u.n * perUpdate);
  const projects = [...byProject.values()].map((s) => ({ ...s, perWrite: s.writes ? s.glm / s.writes : 0 })).sort((a, b) => b.glm - a.glm);
  const glm = projects.reduce((a, s) => a + s.glm, 0);
  return { days, writes: projects.reduce((a, s) => a + s.writes, 0), glm, low: glm * model.band.low, high: glm * model.band.high, projects: projects.slice(0, 15), receipts: rows.length };
}

const spendKey = (days: number, includeLoad: boolean) => `spend:${days}:${includeLoad ? "all" : "apps"}`;

/**
 * The fee model summary and the estimated spend for every period, with and without load generators,
 * as `[key, value]` pairs for the indexer to store.
 */
export function costAggregates(): [string, FeeSummary | Spend | null][] {
  const f = currentFit();
  const indexed = readCursor()?.indexedBlock ?? 0;
  const load = loadGeneratorOwners();
  const projectOf = projectsByWallet();
  const inferredOf = inferredNamesByWallet();
  const contacts = f.model ? projectContactsByProject(projectOf) : new Map<string, ProjectContact>();
  const sinceBlocks = SPEND_DAYS.map((days) => days === 0 ? 0 : indexed - days * BLOCKS_PER_DAY);
  const creates = f.model ? createsByWalletInWindows(sinceBlocks) : [];
  const updates = f.model ? updatesByWalletInWindows(sinceBlocks) : [];
  const out: [string, FeeSummary | Spend | null][] = [["fees", summarize(f)]];
  for (const [i, days] of SPEND_DAYS.entries()) {
    const activity = { creates: creates[i] ?? [], updates: updates[i] ?? [], load, projectOf, inferredOf };
    for (const includeLoad of [false, true]) {
      const spend = estimate(f, days, includeLoad, activity);
      for (const project of spend?.projects ?? []) {
        const contact = contacts.get(project.project);
        if (contact) project.contact = contact;
      }
      out.push([spendKey(days, includeLoad), spend]);
    }
  }
  return out;
}

/** The fee model summary as the indexer last stored it; null until it has. */
export const feeSummary = (): FeeSummary | null => readAggregate<FeeSummary>("fees")?.value ?? null;

/** Estimated spend over `days` (one of SPEND_DAYS; 0 is all time) as the indexer last stored it; null until it has, or without a fee model. */
export const estimatedSpend = (days: number, includeLoad: boolean): Spend | null => readAggregate<Spend | null>(spendKey(days, includeLoad))?.value ?? null;

const perCreateBase = (m: FeeModel) => (m.gas.intercept + m.gas.slope * m.calldata.intercept) * m.gasPrice;
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
}

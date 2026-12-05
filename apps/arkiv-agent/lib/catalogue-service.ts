import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { activeNetwork, repoRoot } from "@arkiv-agent/db";
import type { queries } from "./catalogue-queries";

type Network = ReturnType<typeof activeNetwork>;
type Pending = { resolve: (value: unknown) => void; reject: (error: unknown) => void };
const key = globalThis as typeof globalThis & { arkivCatalogueWorkers?: Map<Network, ReturnType<typeof startWorker>> };
const workers = key.arkivCatalogueWorkers ??= new Map();
let sequence = 0;

function startWorker(network: Network) {
  // Worker runs the workspace source directly so Next's request process never imports the entry point.
  const worker = new Worker(join(repoRoot(), "apps/arkiv-agent/lib/catalogue-worker.ts"), {
    workerData: network, execArgv: ["--experimental-strip-types"],
  });
  const pending = new Map<number, Pending>();
  const fail = (error: unknown) => {
    if (workers.get(network)?.worker === worker) workers.delete(network);
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  };
  worker.on("message", ({ id, ok, value, error }) => {
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    if (!pending.size) worker.unref();
    if (ok) request.resolve(value);
    else request.reject(error);
  });
  worker.on("error", fail);
  worker.on("exit", (code) => fail(new Error(`Catalogue worker exited (${code}).`)));
  worker.unref();
  return { worker, pending, nextId: () => ++sequence };
}

export function catalogueQuery<K extends keyof typeof queries>(name: K, ...args: Parameters<(typeof queries)[K]>): Promise<Awaited<ReturnType<(typeof queries)[K]>>> {
  const network = activeNetwork();
  const entry = workers.get(network) ?? startWorker(network);
  workers.set(network, entry);
  return new Promise((resolve, reject) => {
    const id = entry.nextId();
    entry.pending.set(id, { resolve: (value) => resolve(value as Awaited<ReturnType<(typeof queries)[K]>>), reject });
    try {
      entry.worker.ref();
      entry.worker.postMessage({ id, name, args });
    } catch (error) {
      entry.pending.delete(id);
      if (!entry.pending.size) entry.worker.unref();
      reject(error);
    }
  });
}

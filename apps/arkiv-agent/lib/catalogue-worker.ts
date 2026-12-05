import { parentPort, workerData } from "node:worker_threads";
import { setDefaultNetwork } from "@arkiv-agent/db";
import { queries } from "./catalogue-queries.ts";

const port = parentPort;
if (!port) throw new Error("Catalogue worker requires a parent port.");
setDefaultNetwork(workerData);
port.on("message", async ({ id, name, args }: { id: number; name: keyof typeof queries; args: never[] }) => {
  try {
    const query: (...values: never[]) => unknown = queries[name];
    const value = await query(...args);
    port.postMessage({ id, ok: true, value });
  } catch (error) {
    port.postMessage({ id, ok: false, error });
  }
});

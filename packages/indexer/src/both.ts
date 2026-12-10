// `--network both`: one indexer process per network, side by side, each with its own database and
// lock; output lines are prefixed with the network. Exits when both have, with the worse exit code.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { NetworkId } from "@arkiv-agent/core";

/** What `both` means: the two networks it always ran. Sorbet is indexed only when named (`--network sorbet`). */
export const BOTH_NETWORKS: readonly NetworkId[] = ["rabdi", "tiramisu"];

export async function runBoth(args: readonly string[]): Promise<number> {
  const rest = args.filter((a, i) => a !== "--network" && args[i - 1] !== "--network");
  const codes = await Promise.all(BOTH_NETWORKS.map((network) => new Promise<number>((resolve) => {
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1]!, ...rest, "--network", network], { stdio: ["ignore", "pipe", "pipe"] });
    for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]] as const) {
      createInterface({ input: stream }).on("line", (line) => out.write(`[${network}] ${line}\n`));
    }
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 130 : 1)));
  })));
  return Math.max(...codes);
}

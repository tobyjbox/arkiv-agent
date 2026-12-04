// `--network both`: one indexer process per network, side by side, each with its own database and
// lock; output lines are prefixed with the network. Exits when both have, with the worse exit code.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { NETWORK_IDS } from "@arkiv-agent/core";

export async function runBoth(args: readonly string[]): Promise<number> {
  const rest = args.filter((a, i) => a !== "--network" && args[i - 1] !== "--network");
  const codes = await Promise.all(NETWORK_IDS.map((network) => new Promise<number>((resolve) => {
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1]!, ...rest, "--network", network], { stdio: ["ignore", "pipe", "pipe"] });
    for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]] as const) {
      createInterface({ input: stream }).on("line", (line) => out.write(`[${network}] ${line}\n`));
    }
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 130 : 1)));
  })));
  return Math.max(...codes);
}

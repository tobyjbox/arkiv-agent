import { pageNetwork } from "../../lib/db";
import { cliCommand } from "../../lib/network";
import { RefreshOnChange } from "../pulse/refresh";

/** Insights and Financials show results the indexer stores after it syncs; this stands in until it first has. */
export async function ResultsPending({ title }: { title: string }) {
  const network = await pageNetwork();
  return (
    <div className="mx-auto max-w-[1280px] space-y-4 px-4 pb-16 pt-8 sm:px-6">
      <RefreshOnChange />
      <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">{title}</h1>
      <p className="rounded-md border border-border-subtle bg-surface p-5 text-text-secondary">
        The indexer works these numbers out after it syncs, and hasn&apos;t yet. Start it with <code className="font-mono">{cliCommand("index", network)} --watch</code> and
        they appear within a minute, or run <code className="font-mono">{cliCommand("aggregates", network)}</code> to work them out once.
      </p>
    </div>
  );
}

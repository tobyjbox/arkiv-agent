import { hasAskKey } from "@arkiv-agent/ask";
import { AskView } from "../../components/ask/ask-view";
import { catalogueQuery } from "../../lib/catalogue-service";
import { plainName, projectName } from "../../lib/project-name";
import { isIndexReady, onPageIndex } from "../../lib/db";
import { titled } from "../../lib/metadata";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titled("Ask Arkiv");

const SCOPE_OPTIONS = 40;

async function renderAskPage({ searchParams }: { searchParams: Promise<{ scope?: string; q?: string; pending?: string }> }) {
  if (!(await isIndexReady())) return null;
  const { scope, q, pending } = await searchParams;
  const { top, scoped, labels, examples } = await catalogueQuery("askPage", scope, SCOPE_OPTIONS);
  const realLabels = new Set(labels);
  const label = (d: (typeof top)[number]) => {
    const n = projectName(d.project, realLabels);
    return `${n.kind === "inferred" ? plainName(n, true) : d.project.method === "label" ? d.project.label : `${d.project.label.slice(0, 8)}…`} / ${d.name}`;
  };
  const scopes = [...(scoped && !top.some((d) => d.id === scoped.id) ? [scoped] : []), ...top].map((d) => ({ id: d.id, label: label(d) }));

  return (
    <div className="hero-glow">
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pb-16 pt-10 sm:px-6">
        <AskView examples={examples} scopes={scopes} initialScope={scoped?.id ?? null} initialQuestion={q?.slice(0, 500) ?? null} isPending={pending === "1"} engine={hasAskKey() ? "claude" : "rules"} />
      </div>
    </div>
  );
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function AskPage(props: { searchParams: Promise<{ scope?: string; q?: string; pending?: string }> }) {
  return onPageIndex(() => renderAskPage(props));
}

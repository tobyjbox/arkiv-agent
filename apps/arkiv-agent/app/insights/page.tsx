import { type CohortView, Retention } from "../../components/pulse/retention";
import { ActivityChart } from "../../components/pulse/activity";
import { MetricHelp } from "../../components/pulse/metric-help";
import { PulseControls } from "../../components/pulse/controls";
import { RefreshOnChange } from "../../components/pulse/refresh";
import { Sparkline } from "../../components/ui/sparkline";
import { cohortNetworks, dayLabel, getPulse, type Period, PERIODS, WINDOWS } from "@arkiv-agent/pulse";
import { estimatedSpend } from "@arkiv-agent/cost";
import { formatCount } from "../../lib/format";
import { AboutInfo } from "../../components/ui/about-info";
import { glm } from "../../lib/glm";
import { isIndexReady, pageNetwork, onPageIndex } from "../../lib/db";
import { historyStatus } from "../../lib/history-status";
import { cliCommand, NETWORKS, type NetworkId } from "../../lib/network";
import { blockExplorer, dataExplorerActivity } from "../../lib/network-links";
import { HistoryBanner } from "../../components/shell/history-banner";
import { NotOnNetwork } from "../../components/shell/not-on-network";
import { ResultsPending } from "../../components/ui/results-pending";
import { titled } from "../../lib/metadata";
import { NetAnchor } from "../../components/shell/network-context";
import { InferredLinkCell } from "../../components/ui/project-name";
import { inferredOnly, labelsFromKeys } from "../../lib/project-name";
import { SeededCaption, SeededStrip } from "../../components/shell/seeded-strip";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titled("Insights");

const delta = (now: number, before: number | undefined, period: number, network: string) => {
  if (before === undefined) return `first period on ${network}`;
  if (before === 0) return now ? `new vs previous ${period} d` : `same as previous ${period} d`;
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct > 0 ? "+" : ""}${pct}% vs previous ${period} d`;
};

async function renderPulsePage({ searchParams }: { searchParams: Promise<{ period?: string; load?: string }> }) {
  if (!(await isIndexReady())) return null;
  const params = await searchParams;
  const period = (PERIODS as readonly number[]).includes(Number(params.period)) ? (Number(params.period) as Period) : 30;
  const includeLoad = params.load === "1";
  const network = await pageNetwork();
  const name = NETWORKS[network].name;
  const isLoading = historyStatus(network).state === "loading";
  const dataExplorer = dataExplorerActivity(network);
  const p = getPulse({ period, includeLoad });
  if (!p) return <ResultsPending title="Insights" />;
  const spend = estimatedSpend(period, includeLoad);
  const labels = labelsFromKeys(Object.keys(p.datasetsByProject));
  const days = p.days.map((d) => ({ ...d, day: dayLabel(d.day) }));
  const opensIn = (c: (typeof p.cohorts)[number]) =>
    Object.fromEntries((Object.keys(WINDOWS) as (keyof typeof WINDOWS)[]).map((k) => [k, c.retention[k].reached ? null : Math.max(1, Math.min(...c.projects.map((x) => x.day0 + WINDOWS[k][1] + 1 - p.today)))])) as CohortView["opensIn"];
  // Event cohorts are per network (the indexer keeps each network's own). A network with none points
  // to the networks that have some.
  const withCohorts = cohortNetworks().filter((n): n is NetworkId => n in NETWORKS);
  const elsewhere = withCohorts.includes(network) ? [] : withCohorts;
  const cohorts: CohortView[] = [...p.events, ...p.cohorts].map((c) => ({ id: c.id, label: c.label, source: c.source, projects: c.projects, retention: c.retention, opensIn: opensIn(c) }));
  const tiles = [
    { label: "Active wallets", value: p.totals.wallets, before: p.previous?.wallets, series: p.days.map((d) => d.wallets), definition: "Distinct wallets credited with at least one record creation or update in the selected period. Creations count toward the creator wallet, updates toward the record owner." },
    { label: "Active projects", value: p.totals.projects, before: p.previous?.projects, series: p.days.map((d) => d.projects), definition: "Distinct project labels with at least one wallet that created or updated a record in the selected period. Multiple wallets with the same label count as one project. Unlabelled wallets count only under Active wallets." },
    { label: "Writes", value: p.totals.writes, before: p.previous?.writes, series: p.days.map((d) => d.writes), tooltip: "Creates plus updates, from the ArkivAgent index." },
    { label: "New projects", value: p.totals.newProjects, before: p.previous?.newProjects, series: p.days.map((d) => d.newProjects), tooltip: `Labelled projects whose first write on ${name} fell in the period.` },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 pb-16 pt-8 sm:px-6">
      <RefreshOnChange />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Insights</h1>
          <p className="text-text-secondary">Who is building on Arkiv, and who keeps building.</p>
          <p className="caption text-text-tertiary">
            Raw activity:{" "}
            {dataExplorer && (
              <>
                <a href={dataExplorer} target="_blank" rel="noreferrer" aria-label={`Arkiv data explorer (${name})`} className="underline-offset-2 hover:text-text-primary hover:underline">Arkiv data explorer</a>
                {" · "}
              </>
            )}
            <a href={blockExplorer(network)} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-text-primary hover:underline">{name} block explorer</a>{" "}
            <AboutInfo />
          </p>
        </div>
        <PulseControls period={period} includeLoad={includeLoad} loadWallets={p.loadWallets} />
      </header>
      <SeededStrip />
      <HistoryBanner />

      <p className="caption text-text-tertiary">No weekly summary yet.{process.env.ANTHROPIC_API_KEY ? "" : " (A weekly AI summary needs ANTHROPIC_API_KEY.)"}</p>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-md bg-surface p-5" title={t.tooltip}>
            <div className="label relative flex items-center gap-1 text-text-tertiary">{t.label}{t.definition && <MetricHelp label={t.label} definition={t.definition} />}</div>
            <div className="stat mt-1">{formatCount(t.value)}</div>
            <div className={`caption mt-1 ${t.before !== undefined && t.value > t.before ? "text-live" : "text-text-secondary"}`}>{delta(t.value, t.before, period, name)}{isLoading ? " · so far" : ""}</div>
            <Sparkline points={t.series} height={28} className="mt-2 text-accent" />
          </div>
        ))}
        <NetAnchor href="/financials" className="rounded-md bg-surface p-5 hover:bg-raised" title="Estimated from the fee model and each write's payload size; see Cost for the model and its error.">
          <div className="label text-text-tertiary">GLM spent (est.)</div>
          <div className="stat mt-1">{spend ? glm(spend.glm) : "—"}</div>
          <div className="caption mt-1 text-text-secondary">{spend ? `range ${glm(spend.low)} to ${glm(spend.high)}` : `needs sampled fees (${cliCommand("fees", network)})`}</div>
        </NetAnchor>
      </section>
      <SeededCaption />
      {includeLoad && <p className="rounded-md px-4 py-2 caption tint-warn">Load generators included: {p.loadWallets} wallets that write thousands of records an hour dominate these totals.</p>}

      <section aria-labelledby="retention" className="space-y-3">
        <h2 id="retention" className="text-[20px] font-semibold">Retention</h2>
        {elsewhere[0] && <NotOnNetwork title={`Hackathon cohorts aren't tracked on ${name}.`} line={`ArkivAgent has cohort data for ${elsewhere.map((n) => NETWORKS[n].name).join(" and ")} only.`} to={elsewhere[0]} toName={NETWORKS[elsewhere[0]].name} anchor="retention" />}
        {/* Where the notice shows, it answers "where are the hackathon cohorts", not the event-list hint. */}
        <Retention cohorts={cohorts} hasEvents={p.events.length > 0 || elsewhere.length > 0} />
      </section>

      <section aria-labelledby="activity" className="space-y-3">
        <h2 id="activity" className="text-[20px] font-semibold">Activity over time</h2>
        <ActivityChart days={days} missingDays={p.missingDays} firstDay={dayLabel(p.firstDay)} />
      </section>

      <section aria-labelledby="active" className="space-y-3">
        <h2 id="active" className="text-[20px] font-semibold">Most active projects</h2>
        <div className="overflow-x-auto rounded-md border border-border-subtle bg-surface">
          <table className="w-full text-left">
            <thead className="caption text-text-tertiary">
              <tr className="border-b border-border-subtle">
                <th scope="col" className="px-4 py-2 font-medium">Project</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Writes ({period} d)</th>
                <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">Daily</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Active days</th>
                <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Datasets</th>
                <th scope="col" className="px-3 py-2 font-medium">Last write</th>
              </tr>
            </thead>
            <tbody>
              {p.projects.map((a) => (
                <tr key={a.project} className="border-b border-border-subtle last:border-0">
                  <td className="max-w-[28ch] truncate px-4 py-2">
                    {inferredOnly(a, labels) ? <InferredLinkCell n={inferredOnly(a, labels)!} />
                      : a.isLabel ? <NetAnchor href={`/catalogue?q=${encodeURIComponent(a.project)}`} className="font-mono text-[13px] hover:underline">{a.project}</NetAnchor> : <span className="font-mono text-[13px] text-text-secondary" title="A wallet without a project label">{`${a.project.slice(0, 8)}…${a.project.slice(-4)}`}</span>}
                  </td>
                  <td className="px-3 py-2 text-right" style={{ fontVariantNumeric: "tabular-nums" }}>{formatCount(a.writes)}</td>
                  <td className="hidden w-32 px-3 py-2 sm:table-cell"><Sparkline points={a.daily.slice(-Math.min(period, 30))} height={20} className="text-accent" /></td>
                  <td className="px-3 py-2 text-right" style={{ fontVariantNumeric: "tabular-nums" }}>{a.activeDays}</td>
                  <td className="hidden px-3 py-2 text-right sm:table-cell">{p.datasetsByProject[a.project] ?? "—"}</td>
                  <td className="px-3 py-2 caption text-text-secondary">{dayLabel(a.lastDay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="caption text-text-tertiary">From the ArkivAgent index of {name} since {dayLabel(p.firstDay)}, days in UTC. Projects are named by their records' project label; a wallet's records count for the label it uses most.</p>
    </div>
  );
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function PulsePage(props: { searchParams: Promise<{ period?: string; load?: string }> }) {
  return onPageIndex(() => renderPulsePage(props));
}

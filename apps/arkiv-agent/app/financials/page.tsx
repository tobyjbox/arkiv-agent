import { estimatedSpend, feeSummary, glmPriceOrClose, SPEND_DAYS, type SpendDays } from "@arkiv-agent/cost";
import { NetLink } from "../../components/shell/network-context";
import { Calculator } from "../../components/cost/calculator";
import { PriceChart } from "../../components/cost/price-chart";
import { FeeScatter } from "../../components/cost/fee-scatter";
import { SpendTable } from "../../components/cost/spend-table";
import { RefreshForPrice } from "../../components/cost/refresh-for-price";
import { glm, usd } from "../../lib/glm";
import { formatCount } from "../../lib/format";
import { parseRange } from "../../lib/price-range";
import { isIndexReady, pageNetwork, onPageIndex } from "../../lib/db";
import { cliCommand, NETWORKS } from "../../lib/network";
import { HistoryBanner } from "../../components/shell/history-banner";
import { ResultsPending } from "../../components/ui/results-pending";
import { titled } from "../../lib/metadata";
import { SeededFeesNote, SeededStrip } from "../../components/shell/seeded-strip";

export const dynamic = "force-dynamic";

const PRICE_NOTE = {
  loading: "Fetching the mainnet GLM price for USD amounts; until it arrives, amounts are in GLM only.",
  failed: "No GLM price source answered, so amounts are shown in GLM only.",
  off: "USD amounts are off (GLM_PRICE=off), so amounts are shown in GLM only.",
};
export const generateMetadata = () => titled("Financials");

const int = (v: string | undefined, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};

/** The spend periods, as the `spend` query value, the button text and the heading. 30 days is the default. */
const PERIODS: Record<SpendDays, { param: string; short: string; title: string }> = {
  1: { param: "1d", short: "1d", title: "last 24 hours" },
  7: { param: "7d", short: "7d", title: "last 7 days" },
  30: { param: "30d", short: "30d", title: "last 30 days" },
  90: { param: "90d", short: "90d", title: "last 90 days" },
  0: { param: "all", short: "All time", title: "all time" },
};

async function renderCostPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!(await isIndexReady())) return null;
  const q = await searchParams;
  const includeLoad = q.load === "1";
  const fees = feeSummary();
  if (!fees) return <ResultsPending title="Financials" />;
  const { model, fittedAt, receipts } = fees;
  const days: SpendDays = SPEND_DAYS.find((d) => PERIODS[d].param === q.spend) ?? 30;
  const spend = estimatedSpend(days, includeLoad);
  // Links keep the rest of the address (calculator inputs, chart range) and stay at the spend section.
  const spendHref = (d: SpendDays, load: boolean) => {
    const next = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => typeof e[1] === "string" && e[0] !== "spend" && e[0] !== "load"));
    if (d !== 30) next.set("spend", PERIODS[d].param);
    if (load) next.set("load", "1");
    return `/financials${next.size ? `?${next}` : ""}#spend`;
  };
  const { price, status: priceStatus } = glmPriceOrClose();
  const $ = (x: number) => (price ? usd(x * price.usd) : null);
  const network = await pageNetwork();
  const name = NETWORKS[network].name;
  // Tiramisu keeps its published finding; another network shows it only if its own sample supports it.
  const hasLifetimeFinding = !!model && (network === "tiramisu" || (model.lifetime.n >= 20 && model.lifetime.r2 < 0.05));
  const unit = (["hours", "days", "months"] as const).find((u) => u === q.unit) ?? "days";
  const initial = { writes: int(q.writes, 1, 1_000_000, 1_000), payload: int(q.payload, 1, 100_000, 200), lifetime: int(q.lifetime, 1, 100_000, 7), unit };

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 pb-16 pt-8 sm:px-6">
      <header className="space-y-1">
        <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Financials</h1>
        <p className="text-text-secondary">What writing to Arkiv costs, in GLM, from fees observed on {name}. Every estimate shows its range.</p>
        <p className="caption text-text-tertiary">{price ? `USD amounts use the mainnet GLM price, $${price.usd.toPrecision(4)} (${price.source}, ${price.at.slice(11, 16)} UTC); ${name} testnet GLM itself has no value.` : PRICE_NOTE[priceStatus as Exclude<typeof priceStatus, "ok">]}</p>
        {priceStatus === "loading" && <RefreshForPrice />}
      </header>
      <SeededStrip />
      <SeededFeesNote />
      <HistoryBanner />

      {model ? <Calculator model={model} fittedAt={fittedAt} initial={initial} price={price} hasLifetimeFinding={hasLifetimeFinding} />
        : <p className="rounded-md border border-border-subtle bg-surface p-5 text-text-secondary">Not enough observed fees to estimate yet (have {receipts} receipts; need about 30). Run <code className="font-mono">{cliCommand("fees", network)}</code>.</p>}

      {priceStatus === "off" ? <p className="caption text-text-tertiary">The GLM price chart is off (GLM_PRICE=off).</p> : <PriceChart spot={price} initialDays={parseRange(q.range)} />}

      <section aria-labelledby="spend" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="spend" className="scroll-mt-20 text-[20px] font-semibold">Estimated spend, {PERIODS[days].title}</h2>
          <div className="flex flex-wrap items-center gap-4">
            <nav aria-label="Spend period" className="flex rounded-md border border-border-default p-0.5">
              {SPEND_DAYS.map((d) => (
                <NetLink key={d} href={spendHref(d, includeLoad)} scroll={false} replace aria-current={d === days ? "true" : undefined}
                  className={`rounded-sm px-3 py-1 caption ${d === days ? "bg-raised text-text-primary" : "text-text-secondary hover:text-text-primary"}`}>{PERIODS[d].short}</NetLink>
              ))}
            </nav>
            <NetLink href={spendHref(days, !includeLoad)} scroll={false} replace className="caption text-text-secondary hover:text-text-primary">{includeLoad ? "Exclude load generators" : "Include load generators"}</NetLink>
          </div>
        </div>
        {spend ? (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <div className="rounded-md bg-surface p-5"><div className="label text-text-tertiary">GLM spent (est.)</div><div className="stat mt-1">{glm(spend.glm)}</div><div className="caption text-text-secondary">{$(spend.glm) && <>≈ {$(spend.glm)} · </>}range {glm(spend.low)} to {glm(spend.high)}</div></div>
              <div className="rounded-md bg-surface p-5"><div className="label text-text-tertiary">Writes</div><div className="stat mt-1">{formatCount(spend.writes)}</div><div className="caption text-text-secondary">{includeLoad ? "load generators included" : "load generators excluded"}</div></div>
              <div className="rounded-md bg-surface p-5"><div className="label text-text-tertiary">GLM per write</div><div className="stat mt-1">{glm(spend.writes ? spend.glm / spend.writes : 0)}</div><div className="caption text-text-secondary">average{$(spend.writes ? spend.glm / spend.writes : 0) && <> · ≈ {$(spend.writes ? spend.glm / spend.writes : 0)}</>}</div></div>
            </div>
            <SpendTable spend={spend} price={price} />
            <p className="caption text-text-tertiary">Estimated: each create priced by the fee model from its payload size, each update at the median observed fee per update. Exact fees need one receipt per transaction; ArkivAgent has sampled {formatCount(spend.receipts)}.</p>
          </>
        ) : <p className="text-text-secondary">Needs the fee model (above).</p>}
      </section>

      {model && (
        <section aria-labelledby="model" className="space-y-3">
          <h2 id="model" className="text-[20px] font-semibold">The fee model</h2>
          {hasLifetimeFinding && <p className="rounded-md px-4 py-2 tint-info">Finding: on today&apos;s {name} a record's lifetime doesn't change its fee. Across {model.lifetime.n} sampled creates with lifetimes of {Math.round(model.lifetime.spanDays[0])} to {Math.round(model.lifetime.spanDays[1])} days, lifetime explains {Math.round(model.lifetime.r2 * 100)}% of what's left after calldata. Arkiv plans storage rent, which would change this.</p>}
          <FeeScatter fees={{ ...fees, model }} />
        </section>
      )}
    </div>
  );
}

/** Every index read in the page runs on the network its URL names (T04 index per network). */
export default async function CostPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  return onPageIndex(() => renderCostPage(props));
}

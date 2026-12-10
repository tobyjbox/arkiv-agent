"use client";

import { AskSteps } from "./ask-steps";
import { ArrowUp, ChevronDown, History, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { InterpretationCard, InterpretingCard } from "./interpretation-card";
import { type AskPlan, type AskQuery, askApi, type Failure, type Interpreted, interpretedAnnouncement, leafPaths, replaceAt, runApi } from "./plan";
import { Results, type RunState } from "./results";
import { rabdiLimits } from "../../lib/ask-limits";
import { carryOnSwitch, switchNetwork, useNetHref, useNetwork } from "../shell/network-context";
import { NETWORKS } from "../../lib/network";

type Turn = {
  id: number;
  question: string;
  result: Interpreted | null;
  failure: (Failure & { examples: string[] }) | null;
  run: RunState | null;
};

const HISTORY_KEY = "arkiv-agent.ask.history";
const HISTORY_SIZE = 10;
const EMPTY_RUN: RunState = { status: "querying", rows: [], block: null, cursor: null, ms: null, failure: null, isLoadingMore: false };

function readHistory(): string[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as string[]; } catch { return []; }
}
function remember(q: string) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify([q, ...readHistory().filter((x) => x !== q)].slice(0, HISTORY_SIZE))); } catch { /* private mode: history is optional */ }
}

export function AskView({ examples, scopes, initialScope, initialQuestion, isPending, engine }: {
  examples: string[];
  scopes: { id: string; label: string }[];
  initialScope: string | null;
  initialQuestion: string | null;
  /** Arrived by a network switch: show the question, don't re-run it (live reads cost rate-limited calls). */
  isPending: boolean;
  engine: "rules" | "claude";
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [scope, setScope] = useState<string | null>(initialScope);
  const [announcement, setAnnouncement] = useState("");
  const nextId = useRef(1);
  const update = useCallback((id: number, patch: (t: Turn) => Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch(t) } : t))), []);
  const latest = turns[turns.length - 1];
  const net = useNetHref();
  const { id: network, name, networks } = useNetwork();
  const other = networks.find((n) => n.id !== network)!;
  const limitsOf = useCallback((r: Interpreted) => (NETWORKS[network].sdk === "1.0" ? rabdiLimits(r.plan, r.dataset?.columns ?? null) : []), [network]);
  /** Switch with this question kept and not run: the user chooses to ask again there. */
  const askOn = useCallback((q: string) => switchNetwork(other.id, other.name, `/ask?q=${encodeURIComponent(q)}&pending=1`), [other]);
  useEffect(() => carryOnSwitch(() => (latest ? { q: latest.question, pending: "1" } : null)), [latest]);
  const isBusy = latest !== undefined && (latest.result === null && latest.failure === null || latest.run?.status === "querying");

  const run = useCallback(async (id: number, result: Interpreted, more?: { cursor: string; block: string }) => {
    // A condition this network can't run is never sent (design/08 §2): the card shows why instead.
    if (!more && limitsOf(result).length) { update(id, () => ({ run: null })); return; }
    update(id, (t) => ({ run: more ? { ...t.run!, isLoadingMore: true } : EMPTY_RUN }));
    const r = await runApi(net, { plan: result.plan, ...(more && { cursor: more.cursor, block: more.block }) });
    if (!r.ok) {
      update(id, (t) => ({ run: { ...(t.run ?? EMPTY_RUN), status: "failed", failure: { kind: r.kind, message: r.message, ...(r.retryAfterS !== undefined && { retryAfterS: r.retryAfterS }), ...(more && { atBlock: more.block }) }, isLoadingMore: false } }));
      setAnnouncement(r.kind === "timeout" || r.kind === "unreachable" ? r.message : r.kind === "rate-limited" ? `${r.message} Retry unlocks in ${r.retryAfterS ?? 20} seconds.` : "The query failed.");
      return;
    }
    update(id, (t) => {
      const rows = more ? [...(t.run?.rows ?? []), ...r.rows] : r.rows;
      return {
        result: t.result && { ...t.result, query: r.query, typescript: r.typescript, explorerUrl: r.explorerUrl },
        run: { status: "done", rows, block: r.block, cursor: r.cursor, ms: (more ? t.run?.ms ?? 0 : 0) + r.ms, failure: null, isLoadingMore: false },
      };
    });
    if (!more) setAnnouncement(`${r.rows.length}${r.cursor ? " or more" : ""} results.`);
  }, [update, limitsOf, net]);

  /** A new question starts fresh; a follow-up (the box under the results) narrows the last answer. */
  const ask = useCallback(async (question: string, isFollowUp = false, inScope = scope) => {
    const q = question.trim();
    if (!q) return;
    remember(q);
    const id = nextId.current++;
    const previous = [...turns].reverse().find((t) => t.result)?.result?.plan ?? null;
    setTurns((ts) => [...ts, { id, question: q, result: null, failure: null, run: null }]);
    let r = await askApi(net, { question: q, scope: inScope, previous: isFollowUp ? previous : null });
    // Typed into the top box, a follow-up such as "only for insurer hdfc-ergo" names no dataset and makes
    // no sense alone. Before giving up, read it as a follow-up to the answer on screen.
    if (!r.ok && r.kind === "not-understood" && !isFollowUp && previous) {
      const asFollowUp = await askApi(net, { question: q, scope: inScope, previous });
      if (asFollowUp.ok) r = asFollowUp;
    }
    if (!r.ok) {
      update(id, () => ({ failure: { kind: r.kind, message: r.message, examples: r.examples } }));
      setAnnouncement("Not understood. Example questions are shown below.");
      return;
    }
    const { ok: _, ...result } = r;
    update(id, () => ({ result }));
    const unused = result.plan.ignored?.length ?? 0;
    setAnnouncement(interpretedAnnouncement(leafPaths(result.plan.where).length, unused));
    void run(id, result);
  }, [turns, scope, update, run]);

  const edit = (turn: Turn, path: number[], next: AskQuery | null) => {
    if (!turn.result) return;
    const where = turn.result.plan.where ? replaceAt(turn.result.plan.where, path, next) : next;
    const plan: AskPlan = { ...turn.result.plan, where, explain: turn.result.plan.explain };
    const result = { ...turn.result, plan };
    update(turn.id, () => ({ result }));
    void run(turn.id, result);
  };

  const started = useRef(false);
  useEffect(() => {
    if (initialQuestion && !isPending && !started.current) { started.current = true; void ask(initialQuestion); }
  }, [initialQuestion, isPending, ask]);

  const at = !latest ? 1 : latest.failure || !latest.result ? 2 : latest.run?.status === "done" ? 6 : 5;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-8">
        <header className="space-y-2 text-center lg:text-left">
          <h1 className="flex items-center justify-center gap-3 text-[32px] font-semibold leading-[40px] tracking-[-0.02em] lg:justify-start">
            Ask Arkiv
            <span className="rounded-full border border-ai/50 px-2.5 py-0.5 text-[12px] font-medium uppercase leading-5 tracking-[0.04em] text-ai">Experimental</span>
          </h1>
          <p className="text-text-secondary">Ask in plain English. See the query, the results, and the code.</p>
          <p className="caption text-text-tertiary">Experimental: answers can be wrong or miss conditions. Always check the query shown before relying on a result.</p>
        </header>
        <p className="sr-only" aria-live="polite">{announcement}</p>
        {/* Examples are built across all datasets, so one runs there whatever the scope was. */}
        <QuestionBox onAsk={(q) => ask(q)} onExample={(q) => { setScope(null); void ask(q, false, null); }} isBusy={isBusy} examples={turns.length === 0 ? examples : []} variant="main" />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 caption text-text-tertiary">
          <label className="flex min-w-0 items-center gap-1.5">
            Scope
            <span className="relative min-w-0">
              <select value={scope ?? ""} onChange={(e) => setScope(e.target.value || null)} className="h-7 w-full max-w-[min(300px,70vw)] appearance-none truncate rounded-sm border border-border-default bg-surface pl-2 pr-7 text-text-primary">
                <option value="">All datasets</option>
                {scopes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <ChevronDown size={12} className="pointer-events-none absolute right-2 top-2 text-text-tertiary" aria-hidden />
            </span>
          </label>
          <span>Read-only · runs live on Arkiv testnet</span>
          <span>{engine === "claude" ? "Questions are read by Claude, checked against the catalogue." : "Questions are read by catalogue rules. Add ANTHROPIC_API_KEY to use Claude."}</span>
        </div>

        {turns.length === 0 && (
          <p className="text-text-secondary">
            ArkivAgent turns your question into an Arkiv query using the catalogue's schema, then runs it live. You'll always see the query.
          </p>
        )}
        {turns.length === 0 && isPending && initialQuestion && (
          <div className="flex flex-wrap items-center gap-3 rounded-md p-4 tint-info">
            <p className="min-w-0 flex-1 text-text-secondary">You asked on {other.name}: <span className="text-text-primary">“{initialQuestion}”</span>. Those results were cleared.</p>
            <button type="button" onClick={() => void ask(initialQuestion)} className="h-9 rounded-md bg-accent px-4 font-medium text-on-accent">Ask again on {name}</button>
          </div>
        )}
        {/* One question on screen at a time: the latest, with its answer. Earlier ones stay in memory so a
            follow-up can build on them, and are reachable from the history button in the question box. */}
        {turns.slice(-1).map((t) => {
          return (
            <article key={t.id} className="min-w-0 space-y-3 fade-in">
              <p className="caption text-text-tertiary">You asked: <span className="text-text-secondary">“{t.question}”</span></p>
              {!t.result && !t.failure && <InterpretingCard />}
              {t.failure && <NotUnderstood failure={t.failure} onAsk={ask} />}
              {t.result && <InterpretationCard result={t.result} onEdit={(p, n) => edit(t, p, n)} isBusy={isBusy} limits={limitsOf(t.result)} onAskOther={() => askOn(t.question)} otherName={other.name} />}
              {t.result && t.run && (
                <Results result={t.result} run={t.run}
                  onLoadMore={() => t.run?.cursor && t.run.block && void run(t.id, t.result!, { cursor: t.run.cursor, block: t.run.block })}
                  onRetry={() => {
                    // A gateway timeout on Load more retries that page at its pinned block; anything else starts again.
                    const f = t.run?.failure;
                    if (f?.kind === "gateway-timeout" && f.atBlock && t.run?.cursor) void run(t.id, t.result!, { cursor: t.run.cursor, block: f.atBlock });
                    else void run(t.id, t.result!);
                  }}
                  onLatest={() => void run(t.id, t.result!)} onRemove={(p) => edit(t, p, null)} />
              )}
            </article>
          );
        })}

        {turns.some((t) => t.result) && <QuestionBox onAsk={(q) => ask(q, true)} isBusy={isBusy} examples={[]} variant="follow-up" />}
      </div>
      <AskSteps engine={engine} at={at} hasFailed={Boolean(latest?.failure) || latest?.run?.status === "failed"} />
    </div>
  );
}

function NotUnderstood({ failure, onAsk }: { failure: Failure & { examples: string[] }; onAsk: (q: string) => void }) {
  return (
    <section className="space-y-2 rounded-md border border-border-default bg-surface p-4">
      <p className="text-text-primary">{failure.kind === "refused" ? "Claude declined this question." : "ArkivAgent couldn't turn that into a query."}</p>
      <p className="caption text-text-secondary">Mention a kind of data or an attribute, for example:</p>
      <div className="flex flex-wrap gap-2">
        {failure.examples.map((e) => <button key={e} type="button" onClick={() => onAsk(e)} className="rounded-full border border-border-default px-3 py-1 caption text-text-secondary hover:text-text-primary">{e}</button>)}
      </div>
      {failure.kind === "invalid" && (
        <details className="caption text-text-tertiary"><summary className="cursor-pointer">Technical details</summary><p className="mt-1 font-mono">{failure.message}</p></details>
      )}
    </section>
  );
}

/** Wallet addresses in a chip, middle-truncated: the full question still runs. */
const shortAddresses = (q: string) => q.replace(/\b(0x[0-9a-fA-F]{4})[0-9a-fA-F]{32}([0-9a-fA-F]{4})\b/g, "$1…$2");

function QuestionBox({ onAsk, onExample, isBusy, examples, variant }: {
  onAsk: (q: string) => void;
  onExample?: (q: string) => void;
  isBusy: boolean;
  examples: string[];
  variant: "main" | "follow-up";
}) {
  const isFirst = variant === "main";
  const [text, setText] = useState("");
  const [isFocused, setFocused] = useState(false);
  const [tick, setTick] = useState(0);
  const [history, setHistory] = useState<string[] | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // Placeholder rotates through the examples while empty and unfocused; never under reduced motion.
  useEffect(() => {
    if (examples.length < 2 || text || isFocused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setTick((n) => n + 1), 4_000);
    return () => clearInterval(t);
  }, [examples.length, text, isFocused]);

  // "/" focuses the input from anywhere on the page.
  useEffect(() => {
    if (!isFirst) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.isContentEditable) { e.preventDefault(); box.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFirst]);

  const submit = (q = text) => {
    if (!q.trim() || isBusy) return;
    onAsk(q);
    setText("");
  };
  const placeholder = isFirst ? (examples.length ? examples[tick % examples.length]! : "Ask a new question") : "Ask a follow-up, like “only in Surat”…";

  return (
    <div className={isFirst ? "space-y-3" : "space-y-2"}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}
        className={`relative flex items-start gap-3 rounded-lg border bg-raised px-4 transition-[border-color,box-shadow] duration-200 ${isFirst ? "py-4" : "py-2.5"} ${isFocused ? "border-focus shadow-[0_0_0_1px_var(--color-focus),0_0_48px_color-mix(in_srgb,var(--color-ai)_12%,transparent)]" : "border-border-control shadow-[0_0_48px_var(--glow-ai)]"}`}>
        <Sparkles size={18} className="mt-0.5 shrink-0 text-ai" aria-hidden />
        <label htmlFor={isFirst ? "ask-input" : "ask-follow-up"} className="sr-only">{isFirst ? "Ask a question about data on Arkiv" : "Ask a follow-up"}</label>
        <textarea id={isFirst ? "ask-input" : "ask-follow-up"} ref={box} rows={1} value={text} placeholder={placeholder}
          onChange={(e) => setText(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          className={`min-w-0 flex-1 resize-none bg-transparent text-text-primary outline-none placeholder:text-text-tertiary ${isFirst ? "text-[16px] leading-6" : ""}`} />
        {isFirst && (
          <span className="relative">
            <button type="button" aria-label="Recent questions" aria-expanded={history !== null} onClick={() => setHistory((h) => (h ? null : readHistory()))}
              className="inline-flex size-7 items-center justify-center rounded-sm text-text-tertiary hover:bg-overlay hover:text-text-primary"><History size={16} /></button>
            {history && (
              <div className="absolute right-0 top-full z-20 mt-2 w-[320px] rounded-md border border-border-default bg-overlay p-1 shadow-[0_12px_32px_rgb(0_0_0/0.45)] light:shadow-soft">
                <p className="px-2 py-1.5 label text-text-tertiary">Recent (this browser only)</p>
                {history.length === 0 && <p className="px-2 pb-2 caption text-text-secondary">No questions yet.</p>}
                {history.map((h) => <button key={h} type="button" onClick={() => { setHistory(null); submit(h); }} className="block w-full truncate rounded-sm px-2 py-1.5 text-left text-text-secondary hover:bg-raised hover:text-text-primary">{h}</button>)}
              </div>
            )}
          </span>
        )}
        <button type="submit" disabled={!text.trim() || isBusy} aria-label="Ask"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm bg-accent-fill hover:bg-accent-fill-hover text-on-accent disabled:bg-overlay disabled:text-text-disabled"><ArrowUp size={16} /></button>
      </form>
      {isFirst && examples.length > 0 && (
        <div className="space-y-1.5">
          <div role="group" aria-labelledby="ask-try" className="flex items-center gap-2 overflow-x-auto pb-1 caption [scrollbar-width:none] md:flex-wrap md:justify-center md:overflow-visible">
            <span id="ask-try" className="shrink-0 text-text-tertiary">Try asking</span>
            {examples.map((e) => (
              <button key={e} type="button" title={e} disabled={isBusy} onClick={() => (onExample ?? submit)(e)}
                className="shrink-0 rounded-full border border-border-default px-3 py-1 text-text-secondary hover:border-ai/50 hover:text-text-primary">{shortAddresses(e)}</button>
            ))}
          </div>
          <p className="caption text-center text-text-tertiary">Name a kind of data, then narrow it by a value, a number (over, under), a recent time window, or an owner address.</p>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { ago, formatCount } from "../../lib/format";
import { RollingNumber } from "../ui/rolling-number";
import type { SyncState as State } from "../../lib/sync-state";
import { catchUpText, describeChanges } from "../../lib/change-summary";
import { historyPercent, historySyncText, showsHistoryBar } from "../../lib/history-copy";
import { seedPercent, summarySyncText } from "../../lib/summary-copy";
import { cliCommand } from "../../lib/network";
import { useNetwork } from "../shell/network-context";
import { useLive, useSecondsSince, useSyncState } from "./live-provider";
import { useHistoryPace } from "./use-history-pace";


/** Pattern 1: `● Synced 3 s ago · block 1,204,331`. Age is the index's own heartbeat, not ours. */
export function SyncIndicator() {
  const live = useLive();
  const age = useSecondsSince(live.syncedAt);
  const state = useSyncState();
  const { history, id, seed } = useNetwork();
  const { percent, pace } = useHistoryPace(history.state === "loading", history.percent ?? 0);
  // design/11 §5: a seeded summary import uses the same slot, after the events history (no pace: not measured).
  const summary = history.state !== "loading" && seed?.state === "importing" ? seedPercent(seed) : null;
  const isLoading = (history.state === "loading" || summary !== null) && state !== "offline";
  const historyText = summary !== null ? summarySyncText(summary) : historySyncText({ ...history, percent }, pace);
  const barPercent = summary !== null ? (summary < 100 ? summary : null) : showsHistoryBar({ ...history, percent }) ? historyPercent({ ...history, percent }) : null;
  // The server can't know the age when the page is read, so it doesn't claim one ("Synced 0 s ago").
  const [isMounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const announced = useAnnouncement(state, live.lastChanges);
  const lastUpdate = describeChanges(live.lastChanges);
  const dot = !isMounted ? "bg-text-tertiary" : isLoading ? "bg-warn" : { live: "bg-live", behind: "bg-warn", delayed: "bg-warn", stale: "bg-warn", offline: "bg-danger" }[state];
  const tooltip = `${isLoading ? `${historyText.full} · ` : ""}Last index sync ${live.syncedAt ?? "never"} · block ${formatCount(Number(live.indexedBlock))} · checks every 5 s · source: ArkivAgent index${
    state === "stale" ? ` · the indexer isn't running: start ${cliCommand("index", id)} --watch to keep it live` : ""}${lastUpdate ? ` · ${lastUpdate}` : ""}`;

  return (
    <div className="flex items-center gap-2 whitespace-nowrap caption text-text-tertiary" title={tooltip}>
      <span className="relative flex size-2" aria-hidden>
        {isMounted && state === "live" && !isLoading && <span className="live-ring absolute inset-0 rounded-full bg-live" />}
        <span className={`relative size-2 rounded-full ${dot}`} />
      </span>
      {!isMounted ? (
        <span>Checking sync<span className="hidden xl:inline"> · block {formatCount(Number(live.indexedBlock))}</span></span>
      ) : state === "offline" ? (
        <span>
          Sync paused ·{" "}
          <button type="button" onClick={live.retry} className="text-accent underline-offset-2 hover:underline">Retry</button>
        </span>
      ) : isLoading ? (
        // Above "behind" in priority (design/08 §2): static warn dot, real cursor percentage. Pace (A17) only
        // once measured, and only where the top bar has room (xl); the finish time stays in the tooltip.
        // The bar sits under the label out of flow (no header shift) and is hidden from AT: the label already says the percent.
        <span className="relative inline-block text-warn">
          <span aria-hidden className="sm:hidden">{historyText.short}</span>
          <span aria-hidden className="hidden sm:inline xl:hidden">{historyText.long}</span>
          <span aria-hidden className="hidden xl:inline">{historyText.pace}</span>
          <span className="sr-only">{historyText.full}</span>
          {barPercent !== null && (
            <span aria-hidden data-testid="history-bar" className="absolute inset-x-0 -bottom-1 h-0.5 overflow-hidden rounded-full bg-border-default">
              <span className="block h-full rounded-full bg-warn transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${barPercent}%` }} />
            </span>
          )}
        </span>
      ) : state === "behind" ? (
        <span className="text-warn">Index {formatCount(Number(live.lagBlocks))} blocks behind</span>
      ) : (
        <>
          <span className="hidden xl:inline">
            Synced {ago(age ?? 0)}{state === "delayed" ? " · retrying" : state === "stale" ? " · index not updating" : ""} · block{" "}
            <RollingNumber value={Number(live.indexedBlock)} className="text-text-secondary" />
          </span>
          {/* Below 1280 px the block number goes, so the top bar fits at 1024 px with the network switcher (QA T04). */}
          <span className="xl:hidden">
            {age === null ? "Not synced yet" : `${state === "delayed" ? "Retrying · " : state === "stale" ? "Not updating · " : "Synced "}${ago(age)}`}
          </span>
        </>
      )}
      <span className="sr-only" aria-live="polite">{announced}</span>
    </div>
  );
}

/**
 * Only moves into Delayed or Offline are announced, once each (Pattern 1, screen readers), and a catch-up
 * (T15): the index skipped listing an older span's changes, so the pages refreshed as a whole.
 */
function useAnnouncement(state: State, changes: ReturnType<typeof useLive>["lastChanges"]): string {
  const [text, setText] = useState("");
  const prev = useRef(state);
  useEffect(() => {
    if (state !== prev.current && (state === "delayed" || state === "stale" || state === "offline")) {
      setText({ delayed: "Sync delayed, retrying.", stale: "The index is not updating.", offline: "Sync paused. ArkivAgent can't reach its server." }[state]);
    }
    prev.current = state;
  }, [state]);
  useEffect(() => {
    const caughtUp = changes.find((c) => c.kind === "caught-up");
    if (caughtUp) setText(`The index ${catchUpText(caughtUp)}.`);
  }, [changes]);
  return text;
}

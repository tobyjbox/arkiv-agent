"use client";

import { useEffect, useRef, useState } from "react";
import { ago, formatCount } from "../../lib/format";
import { RollingNumber } from "../ui/rolling-number";
import type { SyncState as State } from "../../lib/sync-state";
import { historySyncText } from "../../lib/history-copy";
import { useNetwork } from "../shell/network-context";
import { useLive, useSecondsSince, useSyncState } from "./live-provider";
import { useHistoryPace } from "./use-history-pace";


/** Pattern 1: `● Synced 3 s ago · block 1,204,331`. Age is the index's own heartbeat, not ours. */
export function SyncIndicator() {
  const live = useLive();
  const age = useSecondsSince(live.syncedAt);
  const state = useSyncState();
  const { history } = useNetwork();
  const isLoading = history.state === "loading" && state !== "offline";
  const { percent, pace } = useHistoryPace(history.state === "loading", history.percent ?? 0);
  const historyText = historySyncText({ ...history, percent }, pace);
  // The server can't know the age when the page is read, so it doesn't claim one ("Synced 0 s ago").
  const [isMounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const announced = useAnnouncement(state);
  const dot = !isMounted ? "bg-text-tertiary" : isLoading ? "bg-warn" : { live: "bg-live", behind: "bg-warn", delayed: "bg-warn", stale: "bg-warn", offline: "bg-danger" }[state];
  const tooltip = `${isLoading ? `${historyText.full} · ` : ""}Last index sync ${live.syncedAt ?? "never"} · block ${formatCount(Number(live.indexedBlock))} · checks every 5 s · source: ArkivAgent index${
    state === "stale" ? " · the indexer isn't running: start `pnpm index --watch` to keep it live" : ""}`;

  return (
    <div className="flex items-center gap-2 whitespace-nowrap caption text-text-tertiary" title={tooltip}>
      <span className="relative flex size-2" aria-hidden>
        {isMounted && state === "live" && !isLoading && <span className="live-ring absolute inset-0 rounded-full bg-live" />}
        <span className={`relative size-2 rounded-full ${dot}`} />
      </span>
      {!isMounted ? (
        <span>Checking sync<span className="hidden lg:inline"> · block {formatCount(Number(live.indexedBlock))}</span></span>
      ) : state === "offline" ? (
        <span>
          Sync paused ·{" "}
          <button type="button" onClick={live.retry} className="text-accent underline-offset-2 hover:underline">Retry</button>
        </span>
      ) : isLoading ? (
        // Above "behind" in priority (design/08 §2): static warn dot, real cursor percentage. Pace (A17) only
        // once measured, and only where it fits: time left from lg, throughput from xl, the rest in the tooltip.
        <span className="text-warn">
          <span aria-hidden className="sm:hidden">{historyText.short}</span>
          <span aria-hidden className="hidden sm:inline lg:hidden">{historyText.long}</span>
          <span aria-hidden className="hidden lg:inline xl:hidden">{historyText.eta}</span>
          <span aria-hidden className="hidden xl:inline">{historyText.pace}</span>
          <span className="sr-only">{historyText.full}</span>
        </span>
      ) : state === "behind" ? (
        <span className="text-warn">Index {formatCount(Number(live.lagBlocks))} blocks behind</span>
      ) : (
        <>
          <span className="hidden lg:inline">
            Synced {ago(age ?? 0)}{state === "delayed" ? " · retrying" : state === "stale" ? " · index not updating" : ""} · block{" "}
            <RollingNumber value={Number(live.indexedBlock)} className="text-text-secondary" />
          </span>
          {/* Narrower screens keep the state and drop the block number. */}
          <span className="lg:hidden">
            {age === null ? "Not synced yet" : `${state === "delayed" ? "Retrying · " : state === "stale" ? "Not updating · " : "Synced "}${ago(age)}`}
          </span>
        </>
      )}
      <span className="sr-only" aria-live="polite">{announced}</span>
    </div>
  );
}

/** Only moves into Delayed or Offline are announced, once each (Pattern 1, screen readers). */
function useAnnouncement(state: State): string {
  const [text, setText] = useState("");
  const prev = useRef(state);
  useEffect(() => {
    if (state !== prev.current && (state === "delayed" || state === "stale" || state === "offline")) {
      setText({ delayed: "Sync delayed, retrying.", stale: "The index is not updating.", offline: "Sync paused. ArkivAgent can't reach its server." }[state]);
    }
    prev.current = state;
  }, [state]);
  return text;
}

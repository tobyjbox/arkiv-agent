"use client";

import { useEffect, useState } from "react";
import { type HistoryPace, type HistoryTracker, historyPace, livePercent, NO_PACE, trackHistory } from "../../lib/history-pace";
import { useLive, useSyncState } from "./live-provider";

/**
 * The history badge's live numbers (A17): each successful poll's cursor goes to the pace tracker, and
 * the percentage follows the polls instead of staying at the page load's. No pace while polls fail or
 * the indexer isn't writing (delayed, stale, offline): the last good stretch would be a stale claim.
 */
export function useHistoryPace(isLoading: boolean, initialPercent: number): { percent: number; pace: HistoryPace } {
  const live = useLive();
  const state = useSyncState();
  const [tracker, setTracker] = useState<HistoryTracker | null>(null);
  const indexed = Number(live.indexedBlock);
  const head = Number(live.chainHead);
  useEffect(() => {
    if (isLoading && live.lastOkAt !== null) setTracker((t) => trackHistory(t, live.lastOkAt!, indexed, head));
  }, [isLoading, live.lastOkAt, indexed, head]);
  const isMoving = state === "live" || state === "behind";
  return { percent: head > 0 ? livePercent(indexed, head) : initialPercent, pace: isMoving ? historyPace(tracker, Date.now()) : NO_PACE };
}

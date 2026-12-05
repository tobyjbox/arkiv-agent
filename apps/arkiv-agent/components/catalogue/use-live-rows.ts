"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { CataloguePageData, DatasetRow } from "../../lib/catalogue";
import { useNetHref } from "../shell/network-context";

const FLASH_MS = 2_000;
const MAX_ANIMATED = 8;
const ANNOUNCE_EVERY_MS = 30_000;
type Flash = "new" | "changed";
const NO_FLASHES = new Map<string, Flash>();
const isChanged = (a: DatasetRow, b: DatasetRow) => a.liveCount !== b.liveCount || a.writes24h !== b.writes24h || a.lastWriteBlock !== b.lastWriteBlock;

type Update = { source: CataloguePageData; data: CataloguePageData; diff: Map<string, Flash> };

/** Refresh only the visible page. A navigation retires results and held updates from the old URL. */
export function useLiveRows(initial: CataloguePageData, query: string, version: number, list: RefObject<HTMLElement | null>) {
  const net = useNetHref();
  const params = new URLSearchParams(query);
  params.set("paged", "1");
  const url = net(`/api/catalogue?${params}`);
  const [applied, setApplied] = useState<Update | null>(null);
  const [held, setHeld] = useState<Update | null>(null);
  const [refreshing, setRefreshing] = useState<CataloguePageData | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const data = applied?.source === initial ? applied.data : initial;
  const current = useRef(data);
  current.current = data;
  const requested = useRef({ source: initial, version });
  const tally = useRef({ datasets: 0, at: Date.now() });

  const apply = (update: Update) => {
    const next = update.diff.size <= MAX_ANIMATED ? update : { ...update, diff: NO_FLASHES };
    setApplied(next);
    setHeld(null);
    if (next.diff.size) setTimeout(() => setApplied((active) => active === next ? { ...next, diff: NO_FLASHES } : active), FLASH_MS);
  };

  useEffect(() => {
    const prior = requested.current;
    requested.current = { source: initial, version };
    if (prior.source !== initial || prior.version === version || version === 0) return;
    const controller = new AbortController();
    setRefreshing(initial);
    void fetch(url, { cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<CataloguePageData> : null)
      .then((next) => {
        if (!next || controller.signal.aborted) return;
        const previous = current.current;
        const equivalentPage = next.page === previous.page;
        const before = new Map(previous.rows.map((row) => [row.id, row]));
        const diff = new Map<string, Flash>();
        if (equivalentPage) for (const row of next.rows) {
          const old = before.get(row.id);
          if (!old) diff.set(row.id, "new");
          else if (isChanged(old, row)) diff.set(row.id, "changed");
        }
        tally.current.datasets += Math.max(0, next.summary.datasets - previous.summary.datasets);
        if (Date.now() - tally.current.at > ANNOUNCE_EVERY_MS && tally.current.datasets > 0) {
          setAnnouncement(`${tally.current.datasets} new datasets since the last update.`);
          tally.current = { datasets: 0, at: Date.now() };
        }
        const el = list.current;
        const isUserInList = !!el && (el.matches(":hover") || el.contains(document.activeElement) || el.scrollTop > 0);
        const update = { source: initial, data: next, diff };
        if (isUserInList && diff.size) setHeld(update);
        else apply(update);
      }).catch(() => { /* The current page stays readable while a later poll retries. */ })
      .finally(() => { if (!controller.signal.aborted) setRefreshing(null); });
    return () => controller.abort();
  }, [version, url, initial, list]);

  const pending = held?.source === initial ? held : null;
  return {
    data, flashes: applied?.source === initial ? applied.diff : NO_FLASHES,
    isRefreshing: refreshing === initial, announcement,
    pending: pending?.diff.size ?? 0,
    applyPending: () => {
      if (!pending) return;
      apply(pending);
      list.current?.scrollTo({ top: 0 });
    },
  };
}

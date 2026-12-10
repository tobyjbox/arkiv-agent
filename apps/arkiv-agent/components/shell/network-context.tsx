"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ComponentProps, createContext, type ReactNode, useCallback, useContext, useEffect } from "react";
import type { HistoryView } from "../../lib/history-copy";
import type { SeedView } from "../../lib/summary-copy";
import { NETWORK_COOKIE, NETWORK_PARAM, networkChoice, type NetworkId, onNetwork } from "../../lib/network";

/**
 * A network as the picker shows it: name, its own index status line ("Live · block N", "Index not built"),
 * and whether its pages are in summary form (genesis-seeded, design/11 §1).
 */
export type NetworkInfo = { id: NetworkId; name: string; status: string; isDefault: boolean; isSummary: boolean };
/** `seed`: the current network's seeded summary and written count, on summary networks only (design/11 §5). */
type NetworkState = { id: NetworkId; name: string; networks: NetworkInfo[]; history: HistoryView; seed: SeedView | null };

const NetworkContext = createContext<NetworkState | null>(null);

export function useNetwork(): NetworkState {
  const net = useContext(NetworkContext);
  if (!net) throw new Error("useNetwork outside NetworkProvider");
  return net;
}

/** `href` on the current network. Every internal link, fetch and redirect goes through this (design/08, check 4). */
export function useNetHref(): (href: string) => string {
  const { id } = useNetwork();
  return useCallback((href: string) => onNetwork(href, id), [id]);
}

/** next/link that keeps the current network. */
export function NetLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={useNetHref()(href)} {...rest} />;
}

const ANNOUNCE_KEY = "arkiv-agent:announce-network";

/** Page state a switch keeps that isn't in the URL (Ask's question). One page registers at a time. */
let carry: (() => Record<string, string> | null) | null = null;
export function carryOnSwitch(get: () => Record<string, string> | null): () => void {
  carry = get;
  return () => { if (carry === get) carry = null; };
}

/**
 * Switches network with a full page load: the layout reads the network on the server, and a full
 * load guarantees no number from the old network stays on screen (design/08 principle 2).
 */
export function switchNetwork(to: NetworkId, name: string, href = `${window.location.pathname}${window.location.search}`) {
  document.cookie = `${NETWORK_COOKIE}=${to}; Max-Age=31536000; Path=/; SameSite=Lax`;
  try { sessionStorage.setItem(ANNOUNCE_KEY, `Now showing ${name} testnet.`); } catch { /* storage blocked: no announcement */ }
  const url = new URL(href, window.location.origin);
  for (const [k, v] of Object.entries(carry?.() ?? {})) url.searchParams.set(k, v);
  // A dataset page may not exist on the other network: the page then falls back to its catalogue with a notice.
  if (/^\/catalogue\/[^/]+$/.test(url.pathname)) url.searchParams.set("switched", "1");
  window.location.assign(onNetwork(`${url.pathname}${url.search}${url.hash}`, to));
}

export function NetworkProvider({ id, networks, history, seed = null, children }: { id: NetworkId; networks: NetworkInfo[]; history: HistoryView; seed?: SeedView | null; children: ReactNode }) {
  const params = useSearchParams();
  const urlChoice = networkChoice(params.get(NETWORK_PARAM));
  // A client navigation that lost or changed the parameter would show this layout's network under
  // another URL. Reload so the server decides again: never mix networks.
  const isStale = urlChoice.kind === "known" && urlChoice.id !== id;
  useEffect(() => { if (isStale) window.location.reload(); }, [isStale]);
  const name = networks.find((n) => n.id === id)!.name;
  return <NetworkContext.Provider value={{ id, name, networks, history, seed }}>{children}</NetworkContext.Provider>;
}

/** Polite "Now showing …" after a switch (the switch itself reloads the page). */
export function NetworkAnnouncer() {
  return (
    <p aria-live="polite" className="sr-only" ref={(el) => {
      if (!el) return;
      try {
        const text = sessionStorage.getItem(ANNOUNCE_KEY);
        if (text) { sessionStorage.removeItem(ANNOUNCE_KEY); setTimeout(() => { el.textContent = text; }, 300); }
      } catch { /* storage blocked */ }
    }} />
  );
}

/** A plain anchor that keeps the current network (where a full page load is wanted). */
export function NetAnchor({ href, ...rest }: Omit<ComponentProps<"a">, "href"> & { href: string }) {
  return <a href={useNetHref()(href)} {...rest} />;
}

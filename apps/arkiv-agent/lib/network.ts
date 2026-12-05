// Which Arkiv network a request shows (design/08-network-switcher.md). The URL decides: no
// `network` parameter is Rabdi (the default), any other network always carries it. Safe for the
// client and the middleware: it imports only the network registry, never a client or a key.
import { DEFAULT_NETWORK, NETWORK_IDS, NETWORKS, type NetworkId, parseNetwork } from "@arkiv-agent/core/network";

export { DEFAULT_NETWORK, NETWORK_IDS, NETWORKS, type NetworkId };

export const NETWORK_PARAM = "network";

/**
 * A CLI command as the user types it for `network`'s pages. The CLIs default to Rabdi whichever page
 * is open, so a hint always names the network (T06 Q2), as the index-not-built panel does.
 */
export const cliCommand = (cmd: string, network: NetworkId) => `pnpm ${cmd} --network ${network}`;
/** Set by the middleware from the URL (never trusted from the client): the raw `network` parameter, or empty. */
export const NETWORK_HEADER = "x-arkiv-network";
/** The request's path, for the unknown-network notice's "same page" buttons. */
export const PATH_HEADER = "x-arkiv-path";
/** Last choice, read only at `/` so shared links stay unambiguous. */
export const NETWORK_COOKIE = "network";

export type NetworkChoice = { kind: "known"; id: NetworkId } | { kind: "unknown"; raw: string };

/** What a `network` parameter asks for. Unknown values are kept (cut short) only to show them, escaped. */
export function networkChoice(raw: string | null | undefined): NetworkChoice {
  if (!raw) return { kind: "known", id: DEFAULT_NETWORK };
  const id = parseNetwork(raw);
  return id ? { kind: "known", id } : { kind: "unknown", raw: raw.slice(0, 40) };
}

/** `href` on network `id`, keeping its other parameters and hash: the default network drops the parameter. */
export function onNetwork(href: string, id: NetworkId): string {
  const url = new URL(href, "http://local");
  if (id === DEFAULT_NETWORK) url.searchParams.delete(NETWORK_PARAM);
  else url.searchParams.set(NETWORK_PARAM, id);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** "Catalogue · Rabdi · ArkivAgent": two tabs on different networks stay distinguishable. */
export const pageTitle = (page: string | null, id: NetworkId) => [page, NETWORKS[id].name, "ArkivAgent"].filter(Boolean).join(" · ");

/** The network an API request names, or a 400 for an unknown one (never a silent fallback). */
export function apiNetwork(request: Request): { id: NetworkId } | { error: Response } {
  const choice = networkChoice(new URL(request.url).searchParams.get(NETWORK_PARAM));
  return choice.kind === "known" ? { id: choice.id } : { error: Response.json({ error: `network must be one of ${NETWORK_IDS.join(", ")}` }, { status: 400 }) };
}

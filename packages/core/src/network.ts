import { defineChain } from "viem";

/**
 * The Arkiv networks ArkivAgent reads: Rabdi (Arkiv's current testnet, the default), Tiramisu (the
 * original testnet, kept for backward compatibility) and Sorbet (a Tiramisu-generation node with a
 * genesis-seeded state, docs/sorbet-spike.md). Ids are an allowlist: nothing outside it ever becomes
 * an RPC endpoint (no arbitrary URLs from requests).
 */
export const NETWORK_IDS = ["rabdi", "tiramisu", "sorbet"] as const;
export type NetworkId = (typeof NETWORK_IDS)[number];

/** With nothing chosen, ArkivAgent opens on Rabdi (owner decision, mission brief). */
export const DEFAULT_NETWORK: NetworkId = "rabdi";

/** How an access key reaches the node: an `X-API-KEY` header (Tiramisu) or the RPC URL's last path segment (Rabdi). */
export type KeyStyle = "header" | "path";

/** How calldata attributes are encoded, named by the node line that writes them (docs/sorbet-spike.md). */
export type AttrFormat = "tiramisu" | "rabdi";

/**
 * What a network's node can do, so code branches on capabilities, never on a network's name. Probed,
 * not discovered: Arkiv has no capability method (F21), so `probedClient` records the build they hold for.
 */
export type Capabilities = {
  /** The Arkiv SDK line its node speaks: 0.8 (cursor pages, payload fields, `NOT`) or 1.0 (offset pages, Rabdi's query rules). */
  sdk: "0.8" | "1.0";
  /** How history is read: `eth_getLogs` at any age, or a block walk outside the node's hot log window. */
  history: "logs" | "walk";
  attrFormat: AttrFormat;
  /** Most of its state was seeded at genesis, with no create events, transactions or fees. */
  genesisSeeded: boolean;
  /** `web3_clientVersion` prefix the flags were probed on; another build gets a warning, not a refusal. */
  probedClient: string;
};

export type Network = Capabilities & {
  id: NetworkId;
  name: string;
  chainId: number;
  rpcUrl: string;
  wsUrl: string;
  explorerUrl: string;
  /** Arkiv's Data Explorer (runs a query string from `?q=`), or null where none is known to serve this network. */
  dataExplorerUrl: string | null;
  blockTimeSeconds: number;
  /** Node maximum rows per `arkiv_query` page. */
  pageSize: number;
  /** `arkiv_query` can select `payload` and `contentType` (Tiramisu). Rabdi has no payload concept: payloads are `bytes` attributes. */
  hasPayloadFields: boolean;
  /** How `arkiv_query` pages: a node cursor bound to a block, or an offset over a stable order. */
  paging: "cursor" | "offset";
  /** Whether reads at a past block (`atBlock`) work. Rabdi serves only its head. */
  keepsPastState: boolean;
  keyStyle: KeyStyle;
  /** Env vars that override the endpoint and carry the access key. */
  env: { rpcUrl: string; key: string };
  nativeSymbol: string;
};

const host = (name: string) => `rpc.${name}.db-chain.testnet.arkiv.network`;

export const NETWORKS: Readonly<Record<NetworkId, Network>> = {
  rabdi: {
    id: "rabdi", name: "Rabdi", chainId: 7_794_095,
    rpcUrl: `https://${host("rabdi")}`, wsUrl: `wss://${host("rabdi")}`,
    explorerUrl: "https://rabdi.explorer.arkiv.network", dataExplorerUrl: null,
    blockTimeSeconds: 2, pageSize: 100, hasPayloadFields: false, paging: "offset", keepsPastState: false,
    keyStyle: "path", env: { rpcUrl: "ARKIV_RABDI_RPC_URL", key: "ARKIV_RABDI_ACCESS_KEY" }, nativeSymbol: "tGLM",
    sdk: "1.0", history: "walk", attrFormat: "rabdi", genesisSeeded: false, probedClient: "reth/v2.7.0-a91d851",
  },
  tiramisu: {
    id: "tiramisu", name: "Tiramisu", chainId: 7_738_577,
    rpcUrl: `https://${host("tiramisu")}`, wsUrl: `wss://${host("tiramisu")}`,
    explorerUrl: "https://tiramisu.explorer.arkiv.network", dataExplorerUrl: "https://data.arkiv.network",
    blockTimeSeconds: 2, pageSize: 200, hasPayloadFields: true, paging: "cursor", keepsPastState: true,
    // Unchanged from before networks existed, so existing `.env` files keep working.
    keyStyle: "header", env: { rpcUrl: "ARKIV_RPC_URL", key: "ARKIV_API_KEY" }, nativeSymbol: "GLM",
    sdk: "0.8", history: "logs", attrFormat: "tiramisu", genesisSeeded: false, probedClient: "reth/v2.5.0-189c0df",
  },
  // Same node build as Tiramisu (spike): its API, page size, cursor paging and calldata format. No key
  // was seen or needed; a key, if Arkiv issues one, goes in the header as on Tiramisu.
  sorbet: {
    id: "sorbet", name: "Sorbet", chainId: 7_706_815,
    rpcUrl: `https://${host("sorbet")}`, wsUrl: `wss://${host("sorbet")}`,
    explorerUrl: "https://sorbet.explorer.arkiv.network", dataExplorerUrl: null,
    blockTimeSeconds: 2, pageSize: 200, hasPayloadFields: true, paging: "cursor", keepsPastState: true,
    keyStyle: "header", env: { rpcUrl: "ARKIV_SORBET_RPC_URL", key: "ARKIV_SORBET_ACCESS_KEY" }, nativeSymbol: "GLM",
    sdk: "0.8", history: "logs", attrFormat: "tiramisu", genesisSeeded: true, probedClient: "reth/v2.5.0-189c0df",
  },
};

/** Whether a node build differs from the one a network's flags were probed on (`web3_clientVersion`). */
export const isUnprobedClient = (network: Network, clientVersion: string) => !clientVersion.startsWith(network.probedClient);

export const isNetworkId = (value: unknown): value is NetworkId => typeof value === "string" && (NETWORK_IDS as readonly string[]).includes(value);

/** A network id from untrusted input (query string, cookie, CLI flag), or null when it is not one of ours. */
export const parseNetwork = (value: unknown): NetworkId | null => {
  const id = typeof value === "string" ? value.trim().toLowerCase() : value;
  return isNetworkId(id) ? id : null;
};

type Env = Readonly<Record<string, string | undefined>>;

/** `ARKIV_NETWORK`, or Rabdi when unset. A value that is not a network is a configuration error, not a silent default. */
export function networkFromEnv(env: Env = process.env): NetworkId {
  const raw = env.ARKIV_NETWORK;
  if (raw === undefined || raw.trim() === "") return DEFAULT_NETWORK;
  const id = parseNetwork(raw);
  if (!id) throw new Error(`ARKIV_NETWORK must be one of ${NETWORK_IDS.join(", ")} (got "${raw.slice(0, 40)}")`);
  return id;
}

/** Where a network's reads go: the URL viem sees (never holding the key) and how the key is attached. */
export type Endpoint = { network: Network; url: string; key: string | undefined };

export function endpoint(id: NetworkId, env: Env = process.env): Endpoint {
  const network = NETWORKS[id];
  const key = env[network.env.key]?.trim() || undefined;
  return { network, url: env[network.env.rpcUrl]?.trim() || network.rpcUrl, key };
}

/** The URL actually fetched: for a path-style key, the key as the URL's last path segment. */
export function keyedUrl(url: string, key: string | undefined, style: KeyStyle): string {
  if (!key || style !== "path") return url;
  const u = new URL(url);
  u.pathname = `${u.pathname.replace(/\/+$/, "")}/${encodeURIComponent(key)}`;
  return u.toString();
}

/** A viem chain for the network. Its RPC URLs never carry a key (the key is attached per request). */
export const viemChain = ({ chainId, name, id, rpcUrl, wsUrl, explorerUrl, nativeSymbol }: Network, url = rpcUrl) =>
  defineChain({
    id: chainId, name, network: id, testnet: true,
    nativeCurrency: { name: "Golem", symbol: nativeSymbol, decimals: 18 },
    rpcUrls: { default: { http: [url], webSocket: [wsUrl] } },
    blockExplorers: { default: { name: `${name} Explorer`, url: explorerUrl } },
  });

/** Every configured access key, raw and URL-encoded, longest first. */
function secrets(env: Env): string[] {
  const keys = Object.values(NETWORKS).flatMap((n) => {
    const key = env[n.env.key]?.trim();
    return key && key.length >= 4 ? [key, encodeURIComponent(key)] : [];
  });
  return [...new Set(keys)].sort((a, b) => b.length - a.length);
}

/** Replaces any configured access key in `text` with `<key>`: for error messages, logs and API responses. */
export function redactKeys(text: string, env: Env = process.env): string {
  return secrets(env).reduce((out, key) => out.split(key).join("<key>"), text);
}

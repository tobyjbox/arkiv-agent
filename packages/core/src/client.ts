import { createPublicClient } from "@arkiv-network/sdk";
import { u64 } from "@arkiv-network/sdk/attr";
import { tiramisu } from "@arkiv-network/sdk/chains";
import { gt } from "@arkiv-network/sdk/query";
import { createPublicClient as createPublicClientV1 } from "@arkiv-network/sdk-v1";
import { http } from "viem";
import { type Endpoint, endpoint, keyedUrl, type NetworkId, viemChain } from "./network.ts";

export type ClientOptions = {
  /** Aborts every request the client makes (Ask uses one client per read, so a timeout stops the read). */
  signal?: AbortSignal;
  retryCount?: number;
  onResponse?: (response: Response) => void;
  /** JSON-RPC batch size: calls made in the same tick go out as one HTTP request (each still counts against the rate limit). */
  batch?: number;
  /** Where endpoint overrides and keys are read from. Defaults to `process.env`. */
  env?: Readonly<Record<string, string | undefined>>;
};

/**
 * The HTTP transport for a network, with retry and backoff for long walks. A header-style key
 * (Tiramisu) goes in `X-API-KEY`. A path-style key (Rabdi) is added to the URL only inside
 * `fetchFn`, so viem never sees it and cannot echo it in an error message (viem errors print the
 * URL). An access key raises the anonymous limits.
 */
function transport({ network, url, key }: Endpoint, { signal, retryCount = 5, onResponse, batch }: ClientOptions) {
  const headers = key && network.keyStyle === "header" ? { "X-API-KEY": key } : undefined;
  const fetchOptions = { ...(headers && { headers }), ...(signal && { signal }) };
  const fetchFn = key && network.keyStyle === "path"
    ? (input: string | URL | Request, init?: RequestInit) => fetch(keyedUrl(String(input), key, "path"), init)
    : undefined;
  // A full 20,000-log page is ~11 MB, over viem's 10 MB default response cap.
  return http(url, {
    retryCount, retryDelay: 400, timeout: 30_000, maxResponseBodySize: 32 * 1024 * 1024, fetchOptions,
    ...(onResponse && { onFetchResponse: onResponse }), ...(fetchFn && { fetchFn }), ...(batch && { batch: { batchSize: batch, wait: 0 } }),
  });
}

/**
 * Read client on SDK 0.8.1 for a Tiramisu-generation node. Tiramisu keeps the SDK's own chain, exactly
 * as before networks existed; other 0.8 networks (Sorbet) get theirs from the registry (the SDK has none).
 */
const sdk08Client = (ep: Endpoint, opts: ClientOptions) =>
  createPublicClient({ chain: ep.network.id === "tiramisu" ? tiramisu : viemChain(ep.network, ep.url), transport: transport(ep, opts) });

/** Rabdi read client on SDK 1.0.1 (Tiramisu's node rejects 1.0's query options, and 0.8.1's queries are rejected by Rabdi's). */
const rabdiClient = (ep: Endpoint, opts: ClientOptions) => createPublicClientV1({ chain: viemChain(ep.network, ep.url), transport: transport(ep, opts) });

/** An SDK 0.8.1 client (Tiramisu, Sorbet); the name predates the third network. */
export type TiramisuClient = ReturnType<typeof sdk08Client>;
export type RabdiClient = ReturnType<typeof rabdiClient>;
/** The Tiramisu client, under the name every caller used before networks existed. */
export type ArkivClient = TiramisuClient;
/** Either network's client. Both are viem public clients, so blocks, transactions, receipts and logs read the same way. */
export type AnyArkivClient = TiramisuClient | RabdiClient;

/**
 * Read-only client for one network, on the SDK line its node speaks (`sdk`). Endpoint and key come
 * from that network's env vars (`ARKIV_RPC_URL` / `ARKIV_API_KEY` for Tiramisu, `ARKIV_RABDI_RPC_URL` /
 * `ARKIV_RABDI_ACCESS_KEY` for Rabdi, `ARKIV_SORBET_RPC_URL` / `ARKIV_SORBET_ACCESS_KEY` for Sorbet),
 * so one network's settings never reach another. Pick the network with
 * `networkFromEnv()` or `parseNetwork()`.
 */
export function createArkivClient(network: "tiramisu" | "sorbet", opts?: ClientOptions): TiramisuClient;
export function createArkivClient(network: "rabdi", opts?: ClientOptions): RabdiClient;
export function createArkivClient(network: NetworkId, opts?: ClientOptions): AnyArkivClient;
export function createArkivClient(network: NetworkId, opts: ClientOptions = {}): AnyArkivClient {
  const ep = endpoint(network, opts.env);
  return ep.network.sdk === "0.8" ? sdk08Client(ep, opts) : rabdiClient(ep, opts);
}

/** An SDK 0.8.1 client for a network whose node speaks 0.8, for callers typed by capability rather than name. */
export function createSdk08Client(network: NetworkId, opts: ClientOptions = {}): TiramisuClient {
  const ep = endpoint(network, opts.env);
  if (ep.network.sdk !== "0.8") throw new Error(`${ep.network.name} speaks SDK ${ep.network.sdk}, not 0.8`);
  return sdk08Client(ep, opts);
}

/**
 * Matches every entity live at `block`. The query language has no "match all"; `$expiresAt` is
 * the one indexed system attribute with an order, and a bound at the read block is ~4x faster
 * on Tiramisu than `> 0` (1.6 s vs 7 s per 200-row page, 2026-10-28). Renders the same on Rabdi.
 */
export const allLive = (block: bigint) => gt("$expiresAt", u64(block));

/** Arkiv's entity registry, the same address on both networks: every entity operation is a transaction to, and log from, here. */
export const ARKIV_ADDRESS = "0x4400000000000000000000000000000000000044" as const;

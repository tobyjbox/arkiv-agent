import { createPrisma, databaseUrl, type Prisma, setDefaultNetwork, withNetwork } from "@arkiv-agent/db";
import { headers } from "next/headers";
import { historyStatus } from "./history-status";
import { apiNetwork, DEFAULT_NETWORK, NETWORK_HEADER, NETWORK_IDS, type NetworkChoice, networkChoice, type NetworkId } from "./network";

// No process-wide network in the app: every index read must sit inside onIndex / onPageIndex /
// onRequestIndex, and one that doesn't throws rather than reading Tiramisu by default (T07 L1). Every
// page, route and the layout import this module, so it runs before any read.
setDefaultNetwork(null);

// One client per network per server process (each network has its own index file, T04); dev hot
// reload would otherwise open new ones per edit.
const cache = globalThis as unknown as { arkivAgentPrismas?: Map<NetworkId, Prisma> };
const prismas = (cache.arkivAgentPrismas ??= new Map());

export const prismaFor = (network: NetworkId): Prisma =>
  prismas.get(network) ?? prismas.set(network, createPrisma(databaseUrl(network))).get(network)!;

/**
 * Runs `fn` against `network`'s index: every packages/db reader called without a network inside it
 * (catalogue, pulse, cost, decode) reads that network's file (T04 `withNetwork`, AsyncLocalStorage).
 * Pages and routes wrap their reads in it; React renders child server components later, outside
 * the scope, so an async child that reads the index wraps its own.
 */
export const onIndex = <T>(network: NetworkId, fn: () => T): T => withNetwork(network, fn);

/**
 * An API handler on the network its request names: a 400 for an unknown one (never a fallback),
 * else the handler with every index read scoped to that network.
 */
export function onRequestIndex<A extends unknown[]>(handler: (request: Request, ...rest: A) => Response | Promise<Response>) {
  return (request: Request, ...rest: A): Response | Promise<Response> => {
    const net = apiNetwork(request);
    return "error" in net ? net.error : onIndex(net.id, () => handler(request, ...rest));
  };
}

/** A page's reads on the network its URL names. */
export async function onPageIndex<T>(fn: () => T | Promise<T>): Promise<T> {
  return onIndex(await pageNetwork(), fn);
}

/** The network this page request shows, from the URL (the middleware copies it into a header the layout can read). */
export async function requestNetwork(): Promise<NetworkChoice> {
  return networkChoice((await headers()).get(NETWORK_HEADER));
}

/** The network a page shows (an unknown one never reaches a page: the layout shows its notice instead). */
export async function pageNetwork(): Promise<NetworkId> {
  const choice = await requestNetwork();
  return choice.kind === "known" ? choice.id : DEFAULT_NETWORK;
}

/** Whether `network`'s index can be read (T04 `historyStatus`: not-built means no usable file). */
export const hasIndex = (network: NetworkId) => historyStatus(network).state !== "not-built";

/**
 * Pages check this first: Next renders them alongside the layout, which shows how to build the index
 * instead, so without it they would still read the missing database and log errors (T21 M2). It is
 * also false on an unknown network, whose notice the layout shows.
 */
export async function isIndexReady(): Promise<boolean> {
  const choice = await requestNetwork();
  return choice.kind === "known" && hasIndex(choice.id);
}

/** For the APIs: a 400 for an unknown network, a 503 that says what to do while its index isn't built, else null. */
export function indexNotReady(request: Request): Response | null {
  const net = apiNetwork(request);
  if ("error" in net) return net.error;
  return hasIndex(net.id) ? null : Response.json({ error: `The ${net.id} index isn't built yet. Run pnpm index --network ${net.id}.` }, { status: 503 });
}

export { NETWORK_IDS };

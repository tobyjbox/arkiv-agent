import { createPrisma, type Prisma } from "@arkiv-agent/db";
import { headers } from "next/headers";
import { historyStatus } from "./history-status";
import { apiNetwork, DEFAULT_NETWORK, NETWORK_HEADER, NETWORK_IDS, type NetworkChoice, networkChoice, type NetworkId } from "./network";

// One client per server process; dev hot reload would otherwise open a new one per edit.
const cache = globalThis as unknown as { arkivAgentPrisma?: Prisma };

export const prisma = cache.arkivAgentPrisma ?? createPrisma();
if (process.env.NODE_ENV !== "production") cache.arkivAgentPrisma = prisma;

/** The network this page request shows, from the URL (the middleware copies it into a header the layout can read). */
export async function requestNetwork(): Promise<NetworkChoice> {
  return networkChoice((await headers()).get(NETWORK_HEADER));
}

/** The network a page shows (an unknown one never reaches a page: the layout shows its notice instead). */
export async function pageNetwork(): Promise<NetworkId> {
  const choice = await requestNetwork();
  return choice.kind === "known" ? choice.id : DEFAULT_NETWORK;
}

/** Whether `network`'s index can be read. Until T04, only Tiramisu has one (see history-status.ts). */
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

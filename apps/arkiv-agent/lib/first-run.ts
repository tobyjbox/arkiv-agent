import type { NetworkId } from "./network";

/** How long a first index takes, per network: only what has been measured (design/08 §2). */
export const FIRST_RUN: Record<NetworkId, string> = {
  // A11: with a key the indexer runs the keyed and public endpoints in parallel (README, Rabdi).
  rabdi: "The first Rabdi run walks every block: about an hour with an access key (ARKIV_RABDI_ACCESS_KEY, keyed and public endpoints in parallel), several hours on the public endpoint alone.",
  tiramisu: "The first Tiramisu run replays Arkiv from block 1.",
  // Spike: about 380 getLogs calls replay its events; its genesis-seeded records have none (T03 refines this copy).
  sorbet: "The first Sorbet run replays its events from block 1, which takes minutes. Most of Sorbet's records were seeded at genesis without events.",
};

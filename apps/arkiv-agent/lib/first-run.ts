import type { NetworkId } from "./network";

/** How long a first index takes, per network: only what has been measured (design/08 §2). */
export const FIRST_RUN: Record<NetworkId, string> = {
  // A11: with a key the indexer runs the keyed and public endpoints in parallel (README, Rabdi).
  rabdi: "The first Rabdi run walks every block: about an hour with an access key (ARKIV_RABDI_ACCESS_KEY, keyed and public endpoints in parallel), several hours on the public endpoint alone.",
  tiramisu: "The first Tiramisu run replays Arkiv from block 1.",
  // Spike: about 380 getLogs spans replay its events. The seeded records have no events, so the index
  // never holds them; the summary import (T06) loads those separately.
  sorbet: "The first Sorbet run replays its written records from block 1, which takes minutes. Records seeded at genesis have no events, so they aren't in this index; the summary import loads them.",
};

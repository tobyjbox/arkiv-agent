import { describe, expect, it } from "vitest";
import { BLOCK_SECONDS } from "./format";
import { NETWORK_IDS, NETWORKS } from "./network";

describe("block time", () => {
  it("is the same on every network, so BLOCK_SECONDS holds for each (design/08 §2)", () => {
    for (const id of NETWORK_IDS) expect(NETWORKS[id].blockTimeSeconds).toBe(BLOCK_SECONDS);
  });
});

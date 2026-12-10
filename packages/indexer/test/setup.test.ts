import { NETWORKS } from "@arkiv-agent/core";
import { describe, expect, it } from "vitest";
import { BOTH_NETWORKS } from "../src/both.ts";
import { indexerSetup } from "../src/setup.ts";

// Building a setup creates clients only; nothing is fetched until a read.
describe("indexerSetup by capability", () => {
  it("reads Sorbet like Tiramisu: getLogs spans, the Tiramisu calldata format, current state from getEntity", () => {
    const sorbet = indexerSetup("sorbet");
    expect(sorbet.reader.network).toBe(NETWORKS.sorbet);
    expect(sorbet.format).toBe("tiramisu");
    expect(sorbet.current).toBeTypeOf("function");
    expect(sorbet.reader.span).toBe(indexerSetup("tiramisu").reader.span);
  });

  it("keeps Rabdi on its walk with lanes and no current-state reads", () => {
    const rabdi = indexerSetup("rabdi");
    expect(rabdi.format).toBe("rabdi");
    expect(rabdi.current).toBeUndefined();
    expect(rabdi.reader.network).toBe(NETWORKS.rabdi);
  });

  it("keeps `--network both` to the two networks it always ran", () => {
    expect(BOTH_NETWORKS).toEqual(["rabdi", "tiramisu"]);
  });
});

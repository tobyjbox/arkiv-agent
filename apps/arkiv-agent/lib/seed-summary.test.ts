import { describe, expect, it } from "vitest";
import { seedSummary, seedView } from "./seed-summary";

describe("seed summary accessor (T12; T06 wires the profile)", () => {
  it("gives nothing on networks that aren't genesis-seeded", () => {
    expect(seedView("tiramisu", { state: "built", seeded: 1, asOfBlock: 1 }, 5)).toBeNull();
    expect(seedView("rabdi", null, 5)).toBeNull();
  });

  it("reports a missing summary with the written count, and passes a summary through", () => {
    expect(seedView("sorbet", null, 123)).toEqual({ state: "missing", written: 123 });
    expect(seedView("sorbet", { state: "importing", done: 1, total: 4, asOfBlock: 9 }, null)).toEqual({ state: "importing", done: 1, total: 4, asOfBlock: 9, written: null });
    expect(seedView("sorbet", { state: "built", seeded: 7, asOfBlock: 9 }, 3)).toEqual({ state: "built", seeded: 7, asOfBlock: 9, written: 3 });
  });

  it("is a stub until T06 reads the profile file", () => {
    expect(seedSummary("sorbet")).toBeNull();
  });
});

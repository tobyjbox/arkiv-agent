import { afterEach, describe, expect, it } from "vitest";
import { activeNetwork, databasePath, setDefaultNetwork, withNetwork } from "../src/path.ts";
import { readDb } from "../src/read.ts";

describe("network scope without a process default (T07 L1)", () => {
  afterEach(() => setDefaultNetwork("tiramisu"));

  it("keeps Tiramisu as the CLI default when nothing is set", () => {
    expect(activeNetwork()).toBe("tiramisu");
  });

  it("throws on an unscoped read once the default is cleared, before opening any file", () => {
    setDefaultNetwork(null);
    expect(() => activeNetwork()).toThrow(/outside a network scope/);
    expect(() => databasePath()).toThrow(/outside a network scope/);
    expect(() => readDb()).toThrow(/outside a network scope/);
  });

  it("still reads the scoped network, including after an await", async () => {
    setDefaultNetwork(null);
    expect(withNetwork("rabdi", () => activeNetwork())).toBe("rabdi");
    await expect(withNetwork("tiramisu", async () => { await Promise.resolve(); return activeNetwork(); })).resolves.toBe("tiramisu");
    expect(databasePath("rabdi")).toMatch(/arkiv-agent-rabdi\.db$/); // an explicit network needs no scope
    expect(databasePath("sorbet")).toMatch(/arkiv-agent-sorbet\.db$/);
  });
});

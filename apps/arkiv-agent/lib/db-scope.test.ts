import { activeNetwork } from "@arkiv-agent/db";
import { describe, expect, it } from "vitest";
import { onIndex } from "./db";

describe("the app has no default network (T07 L1)", () => {
  it("throws on an index read outside onIndex instead of reading Tiramisu", () => {
    expect(() => activeNetwork()).toThrow(/outside a network scope/);
  });

  it("reads the network a page or route scoped", () => {
    expect(onIndex("rabdi", () => activeNetwork())).toBe("rabdi");
    expect(onIndex("tiramisu", () => activeNetwork())).toBe("tiramisu");
  });
});

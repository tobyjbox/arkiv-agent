import { describe, expect, it } from "vitest";
import { cliCommand } from "./network";

describe("CLI hints name the page's network (T06 Q2)", () => {
  it("on either network, since the CLIs default to Rabdi", () => {
    expect(cliCommand("index", "tiramisu")).toBe("pnpm index --network tiramisu");
    expect(cliCommand("aggregates", "rabdi")).toBe("pnpm aggregates --network rabdi");
  });
});

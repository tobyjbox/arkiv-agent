import { describe, expect, it } from "vitest";
import { hideColours, keyState, showColours } from "./colour-key.ts";

const colours = ["agents", "finance", "health"];

describe("colour key (A44)", () => {
  it("hides every colour and keeps the broken-links switch as it was", () => {
    expect([...hideColours(new Set(), colours)].sort()).toEqual(colours);
    expect([...hideColours(new Set(["broken", "finance"]), colours)].sort()).toEqual(["agents", "broken", "finance", "health"]);
  });
  it("shows every colour and keeps the broken-links switch as it was", () => {
    expect([...showColours(new Set(["broken", "agents", "health"]), colours)]).toEqual(["broken"]);
  });
  it("after Hide all, one click shows only that colour", () => {
    const off = new Set(hideColours(new Set(), colours));
    off.delete("finance");
    expect(keyState(off, colours)).toEqual({ isAnyShown: true, isAnyHidden: true });
    expect(colours.filter((c) => !off.has(c))).toEqual(["finance"]);
  });
  it("reports what is shown and hidden, ignoring the broken-links switch", () => {
    expect(keyState(new Set(), colours)).toEqual({ isAnyShown: true, isAnyHidden: false });
    expect(keyState(new Set(["broken"]), colours)).toEqual({ isAnyShown: true, isAnyHidden: false });
    expect(keyState(new Set(colours), colours)).toEqual({ isAnyShown: false, isAnyHidden: true });
  });
});

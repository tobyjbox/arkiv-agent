import { describe, expect, it } from "vitest";
import { explainerPoints } from "./map-explainer";

const text = (...a: Parameters<typeof explainerPoints>) => explainerPoints(...a).map((p) => p.text).join("\n");

describe("selected-view explainer (A41)", () => {
  it("names the project as the map draws it; ≈ and its meaning only for an inferred name", () => {
    const inferred = text({ label: "Battle Arena", inferred: true }, 10, 200, 5);
    expect(inferred).toContain("here “≈ Battle Arena”.");
    expect(inferred).toContain("The ≈ means the name is inferred");
    const label = text({ label: "axis" }, 10, 200, 5);
    expect(label).toContain("here “axis”.");
    expect(label).not.toContain("≈");
  });

  it("says lights show only for the selection on a large map, and not on a small one", () => {
    expect(text({ label: "axis" }, 1500, 200, 5)).toContain("only the selected project’s links carry moving lights");
    expect(text({ label: "axis" }, 200, 200, 5)).toContain("this map has 200 record links");
    expect(text({ label: "axis" }, 199, 200, 5)).not.toContain("Why the lights show only now");
  });

  it("states the real rules: up to 5 lights, red at more than half broken, small planets with no fixed colour", () => {
    const t = text({ label: "axis" }, 10, 200, 5);
    expect(t).toContain("up to 5.");
    expect(t).toContain("more than half of a line’s links are broken");
    expect(t).toContain("small glowing planets");
    expect(t).not.toMatch(/pink/i);
  });
});

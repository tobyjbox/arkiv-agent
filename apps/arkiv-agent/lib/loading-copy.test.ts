import { describe, expect, it } from "vitest";
import { type LoadingPage, loadingCopy } from "./loading-copy";

const PAGES: LoadingPage[] = ["page", "catalogue", "dataset", "insights", "financials", "ask", "decode"];

describe("loading copy (T26, A27)", () => {
  it("names the network in every line and every still-working line", () => {
    for (const page of PAGES) {
      const { line, slow } = loadingCopy(page, "Rabdi");
      expect(line).toMatch(/^Loading .*Rabdi/);
      expect(slow).toMatch(/^Still working: .*Rabdi/);
    }
  });

  it("says what is loading, in plain words", () => {
    expect(loadingCopy("catalogue", "Tiramisu").line).toBe("Loading the Tiramisu catalogue");
    expect(loadingCopy("insights", "Rabdi").line).toBe("Loading Rabdi insights");
  });

  it("uses no em-dash and no trailing ellipsis (the view adds it, the screen reader line has none)", () => {
    for (const page of PAGES) for (const text of Object.values(loadingCopy(page, "Rabdi"))) expect(text).not.toMatch(/—|…$/);
  });
});

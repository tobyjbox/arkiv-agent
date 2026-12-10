import { expect, test } from "@playwright/test";
import { at, E2E_NETWORK, open } from "./open";

// The network switcher (design/08-network-switcher.md §3). Runs with E2E_NETWORK's index built; the
// other network may have none, which is itself a state the switcher must handle (check 19).
const PAGES = ["/catalogue", "/insights", "/financials", "/ask", "/decode"];
const NAME = { rabdi: "Rabdi", tiramisu: "Tiramisu", sorbet: "Sorbet" } as const;

test("no parameter means Rabdi; the chip and title say so (checks 1, 2)", async ({ page }) => {
  await page.goto("/catalogue");
  await expect(page.getByRole("button", { name: "Network: Rabdi testnet. Change network" })).toBeVisible();
  await expect(page).toHaveTitle(/· Rabdi · ArkivAgent$/);
  // Built or not, the top bar, nav and footer stay (check 19).
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("Now showing Rabdi.");
});

test("every page names its network, and internal links keep it (checks 2, 4)", async ({ page }) => {
  for (const path of PAGES) {
    await open(page, path);
    await expect(page).toHaveTitle(new RegExp(`· ${NAME[E2E_NETWORK]} · ArkivAgent$`));
    const hrefs = await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    for (const href of hrefs) {
      if (E2E_NETWORK === "tiramisu") expect(href, `${path} → ${href}`).toContain("network=tiramisu");
      else expect(href, `${path} → ${href}`).not.toContain("network=");
    }
  }
});

test("API requests carry the network (check 4)", async ({ page }) => {
  const apis: string[] = [];
  page.on("request", (r) => { if (new URL(r.url()).pathname.startsWith("/api/")) apis.push(r.url()); });
  await open(page, "/catalogue");
  await page.waitForTimeout(6_000); // one live poll
  for (const url of apis) {
    if (E2E_NETWORK === "tiramisu") expect(url).toContain("network=tiramisu");
    else expect(url).not.toContain("network=");
  }
});

test("the menu switches with a full load and keeps the page; keyboard works (checks 3, 7)", async ({ page }) => {
  await open(page, "/insights");
  const chip = page.getByRole("button", { name: /^Network: / });
  await chip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu", { name: "Network" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu", { name: "Network" })).toHaveCount(0);
  await expect(chip).toBeFocused();
  // Keyboard switch: focus opens on the current network, ↓ wraps to the other one.
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  const other = E2E_NETWORK === "tiramisu" ? "rabdi" : "tiramisu";
  await expect(page.getByRole("menuitemradio", { name: new RegExp(NAME[other]) })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(other === "tiramisu" ? /\/insights\?network=tiramisu$/ : /\/insights$/);
  const after = page.getByRole("button", { name: `Network: ${NAME[other]} testnet. Change network` });
  await expect(after).toBeVisible();
  await expect(after).toBeFocused(); // design/08 l.79: focus stays on the chip (T06 Q3)
});

test("an unknown network is named, escaped, and offers both (check 6)", async ({ page }) => {
  await page.goto("/catalogue?network=%3Cb%3Efoo");
  await expect(page.getByRole("heading", { name: "Unknown network" })).toBeVisible();
  await expect(page.getByText("‘<b>foo’")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open on Rabdi" })).toHaveAttribute("href", "/catalogue");
  await expect(page.getByRole("link", { name: "Open on Tiramisu" })).toHaveAttribute("href", "/catalogue?network=tiramisu");
});

test("an API request for an unknown network is refused, not defaulted", async ({ request }) => {
  expect((await request.get("/api/changes?network=foo")).status()).toBe(400);
});

test("a dataset missing on the network falls back to its catalogue after a switch", async ({ page }) => {
  await page.goto(at("/catalogue/000000000000?switched=1"));
  await expect(page).toHaveURL(/\/catalogue\?missing=1/);
  await expect(page.getByRole("status").filter({ hasText: "That dataset isn't on" })).toBeVisible();
});

test("Ask arrived by a switch shows the question and runs nothing", async ({ page }) => {
  const asks: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/ask")) asks.push(r.url()); });
  await open(page, "/ask?q=anything%20at%20all&pending=1");
  await expect(page.getByRole("button", { name: `Ask again on ${NAME[E2E_NETWORK]}` })).toBeVisible();
  expect(asks).toEqual([]);
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("the chip is on row 1, 44 px tall, and nothing overflows (check 9)", async ({ page }) => {
    for (const path of ["/catalogue", "/ask"]) {
      await open(page, path);
      const box = (await page.getByRole("button", { name: /^Network: / }).boundingBox())!;
      expect(box.y).toBeLessThan(60);
      // The chip draws 32 px; a pseudo-element widens its hit area. Probe 22 px either side of its centre.
      const cy = box.y + box.height / 2, cx = box.x + box.width / 2;
      for (const y of [cy - 21.5, cy + 21.5]) {
        expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest("[data-testid=network-chip]") !== null, [cx, y])).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    }
  });
  test("the open menu fits: the viewport less 16 px each side, under the chip (check 9, T06 Q4)", async ({ page }) => {
    await open(page, "/catalogue");
    const chip = page.getByRole("button", { name: /^Network: / });
    await chip.click();
    const menu = (await page.getByRole("menu", { name: "Network" }).boundingBox())!;
    const chipBox = (await chip.boundingBox())!;
    expect(menu.x).toBeCloseTo(16, 0);
    expect(menu.width).toBeCloseTo(343, 0);
    expect(menu.y).toBeGreaterThan(chipBox.y + chipBox.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

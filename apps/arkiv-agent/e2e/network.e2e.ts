import { expect, test } from "@playwright/test";
import { at, E2E_NETWORK, NETWORK, open } from "./open";

// The network switcher (design/08-network-switcher.md §3). Runs with E2E_NETWORK's index built; the
// other network may have none, which is itself a state the switcher must handle (check 19).
const PAGES = ["/catalogue", "/insights", "/financials", "/ask", "/decode"];
const NAME = { rabdi: "Rabdi", tiramisu: "Tiramisu", sorbet: "Sorbet" } as const;
const ORDER = ["rabdi", "tiramisu", "sorbet"] as const;
/** The chip's accessible name: Sorbet adds "summary data" (design/11 §1). */
const chipName = (id: keyof typeof NAME) => `Network: ${NAME[id]} testnet${id === "sorbet" ? ", summary data" : ""}. Change network`;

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
      if (!NETWORK.isDefault) expect(href, `${path} → ${href}`).toContain(`network=${E2E_NETWORK}`);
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
    if (!NETWORK.isDefault) expect(url).toContain(`network=${E2E_NETWORK}`);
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
  // Keyboard switch: focus opens on the current network, ↓ moves to the next one in menu order (wrapping).
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  const other = ORDER[(ORDER.indexOf(E2E_NETWORK) + 1) % ORDER.length]!;
  await expect(page.getByRole("menuitemradio", { name: new RegExp(NAME[other]) })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(other === "rabdi" ? /\/insights$/ : new RegExp(`/insights\\?network=${other}$`));
  const after = page.getByRole("button", { name: chipName(other) });
  await expect(after).toBeVisible();
  await expect(after).toBeFocused(); // design/08 l.79: focus stays on the chip (T06 Q3)
});

test("an unknown network is named, escaped, and offers all three (check 6, design/11 §1)", async ({ page }) => {
  await page.goto("/catalogue?network=%3Cb%3Efoo");
  await expect(page.getByRole("heading", { name: "Unknown network" })).toBeVisible();
  await expect(page.getByText("‘<b>foo’")).toBeVisible();
  await expect(page.getByText("It reads Rabdi, Tiramisu and Sorbet.")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Open on / })).toHaveText(["Open on Rabdi", "Open on Tiramisu", "Open on Sorbet"]);
  await expect(page.getByRole("link", { name: "Open on Rabdi" })).toHaveAttribute("href", "/catalogue");
  await expect(page.getByRole("link", { name: "Open on Tiramisu" })).toHaveAttribute("href", "/catalogue?network=tiramisu");
  await expect(page.getByRole("link", { name: "Open on Sorbet" })).toHaveAttribute("href", "/catalogue?network=sorbet");
});

test("three networks in menu order; Sorbet is tagged summary and opens with ?network=sorbet (design/11 §1)", async ({ page }) => {
  await open(page, "/catalogue");
  await page.getByRole("button", { name: /^Network: / }).click();
  const items = page.getByRole("menuitemradio");
  await expect(items).toHaveCount(3);
  for (const [i, id] of ORDER.entries()) await expect(items.nth(i)).toContainText(NAME[id]);
  await expect(items.nth(2)).toContainText("testnet · summary");
  await expect(items.nth(0)).not.toContainText("summary");
  if (E2E_NETWORK !== "sorbet") {
    await items.nth(2).click();
    await expect(page).toHaveURL(/\/catalogue\?network=sorbet$/);
  } else await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: chipName("sorbet") })).toBeVisible();
  await expect(page).toHaveTitle(/· Sorbet · ArkivAgent$/);
  await expect(page.getByRole("contentinfo")).toContainText("Rabdi, Tiramisu and Sorbet. Now showing Sorbet.");
});

test("the palette offers a switch to every other network, Sorbet included", async ({ page }) => {
  await open(page, "/catalogue");
  await page.keyboard.press("Control+k");
  const others = ORDER.filter((id) => id !== E2E_NETWORK);
  for (const id of others) await expect(page.getByRole("option", { name: new RegExp(`Switch to ${NAME[id]}`) })).toBeVisible();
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

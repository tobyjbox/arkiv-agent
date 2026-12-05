import { expect, type Page, test } from "@playwright/test";
import { open } from "./open";

// The decode project picker's List / By domain toggle (T18, A20).
const picker = (page: Page) => page.getByRole("region", { name: "Map" }).locator("aside");
const toggle = (page: Page, name: "List" | "By domain") => picker(page).getByRole("group", { name: "Show projects as" }).getByRole("button", { name });

test("By domain groups the projects, Show all opens a group, a click selects, and the choice is remembered", async ({ page }) => {
  await open(page, "/decode");
  await expect(toggle(page, "List")).toHaveAttribute("aria-pressed", "true");
  await toggle(page, "By domain").click();
  await expect(toggle(page, "By domain")).toHaveAttribute("aria-pressed", "true");

  const domains = page.getByTestId("picker-domains");
  const groups = domains.locator("section");
  expect(await groups.count()).toBeGreaterThan(1);
  // Each heading carries its project count; rows show the projects under it, biggest first.
  const first = groups.first();
  const count = Number(await first.locator("h3 [aria-label$=project], h3 [aria-label$=projects]").innerText());
  const rows = first.getByRole("listitem");
  expect(await rows.count()).toBe(Math.min(count, 4));
  const lives = (await rows.locator(".caption").allInnerTexts()).map((t) => Number(t.replace(/\D/g, "")));
  expect([...lives].sort((a, b) => b - a)).toEqual(lives);

  const showAll = domains.getByRole("button", { name: /^Show all \d+/ }).first();
  if (await showAll.count()) {
    // Pinned by its heading: the button's text changes once it is clicked.
    const heading = await showAll.evaluate((b) => b.closest("section")!.getAttribute("aria-labelledby"));
    const group = page.locator(`section[aria-labelledby="${heading}"]`);
    const n = Number((await showAll.innerText()).match(/\d+/)![0]);
    await showAll.click();
    await expect(group.getByRole("listitem")).toHaveCount(n);
    await expect(group.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
  }

  await page.reload();
  await expect(toggle(page, "By domain")).toHaveAttribute("aria-pressed", "true");

  const name = (await page.getByTestId("picker-domains").getByRole("listitem").first().locator(".mono-sm").innerText()).trim();
  await page.getByTestId("picker-domains").getByRole("listitem").first().getByRole("button").click();
  await expect(page.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  await expect(picker(page).locator("h2")).toHaveText(name);
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("44 px targets and no overflow in both views", async ({ page }) => {
    await open(page, "/decode");
    for (const mode of ["List", "By domain"] as const) {
      await toggle(page, mode).click();
      const heights = await picker(page).getByRole("button").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height));
      expect(Math.min(...heights), mode).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), mode).toBeLessThanOrEqual(375);
    }
  });
});

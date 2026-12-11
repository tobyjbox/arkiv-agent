import { expect, type Page, test } from "@playwright/test";
import { open } from "./open";

// Hub names go to the largest projects on show, up to 30 (A47), not to those over a fixed record count.
// The map element carries how many hubs carry a name; the caption under the map says how many projects show.
const named = async (page: Page) => Number((await page.locator("[data-hub-labels]").first().getAttribute("data-hub-labels")) ?? NaN);
const key = (page: Page) => page.getByRole("list", { name: "Show or hide by colour" });
const colours = (page: Page) => key(page).locator("button[aria-pressed]:not(:has-text(\"Mostly broken links\"))");
const projectCount = async (page: Page) => Number((await page.getByText(/ projects? · .* datasets? · drag to turn/).filter({ visible: true }).first().innerText()).split(" ")[0]!.replace(/\D/g, ""));
const LABEL_MAX = 30;

test("the largest shown projects carry their names, also after the colour key hides the big ones", async ({ page }) => {
  await open(page, "/decode");
  await expect(key(page)).toBeVisible();
  await expect.poll(() => named(page), { timeout: 30_000 }).toBeGreaterThan(0);
  await expect.poll(async () => Math.min(LABEL_MAX, await projectCount(page)) === (await named(page))).toBe(true);

  // One colour at a time: every shown project is named while there are at most 30 of them.
  const count = await colours(page).count();
  for (let i = 0; i < count; i++) {
    await key(page).getByRole("button", { name: "Hide all" }).click();
    await colours(page).nth(i).click();
    await expect.poll(async () => { const shown = await projectCount(page); return shown > 0 && Math.min(LABEL_MAX, shown) === (await named(page)); }).toBe(true);
  }
});

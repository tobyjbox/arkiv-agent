import { expect, type Page, test } from "@playwright/test";
import { mapProjects, ONE_PROJECT, open } from "./open";

// The project-to-dataset lines are one batched draw (T13). The map element carries how many it draws,
// so this checks they still hide with a selection and with the colour key, as the per-line objects did.
const drawn = async (page: Page) => Number((await page.locator("[data-member-lines]").first().getAttribute("data-member-lines")) ?? NaN);
const key = (page: Page) => page.getByRole("list", { name: "Show or hide by colour" });

test("membership lines follow selection focus and the colour key", async ({ page }) => {
  await open(page, "/decode");
  await expect.poll(() => drawn(page), { timeout: 30_000 }).toBeGreaterThan(0);
  // Let the start-up steps finish, so every line is on the map.
  await expect(key(page)).toBeVisible();
  await expect.poll(async () => { const a = await drawn(page); await page.waitForTimeout(400); return a === (await drawn(page)) ? a : -1; }).toBeGreaterThan(0);
  const all = await drawn(page);
  // Selecting the only project keeps every line: nothing to hide.
  test.skip(await mapProjects(page) < 2, ONE_PROJECT);

  // Select a project from the list: only its own lines stay.
  await page.locator("section[aria-label=Map] li button:has(span.mono-sm)").first().click();
  await expect(page.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  await expect.poll(() => drawn(page)).toBeLessThan(all);

  // Back to the whole map: every line again.
  await page.getByRole("button", { name: "Back to the full map" }).click();
  await expect.poll(() => drawn(page)).toBe(all);

  // Hide every colour: no projects, so no lines; Show all brings them back.
  await key(page).getByRole("button", { name: "Hide all" }).click();
  await expect.poll(() => drawn(page)).toBe(0);
  await key(page).getByRole("button", { name: "Show all" }).click();
  await expect.poll(() => drawn(page)).toBe(all);
});

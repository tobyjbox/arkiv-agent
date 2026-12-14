import { expect, type Page, test } from "@playwright/test";
import { open, SERVER_RENDER } from "./open";

// A record's summary opens in a panel beside the records table, inside the pane (T27, A28), not in a
// modal. The dataset comes from this checkout's index: the first project's first dataset, picked
// through the map search, so the test names none.
const field = (page: Page) => page.getByRole("combobox", { name: "Find a project or dataset on the map" });
const records = (page: Page) => page.getByRole("region", { name: "Live records" });
const summary = (page: Page) => page.getByRole("region", { name: "Record summary" });
const rowButton = (page: Page, i: number) => records(page).locator("tbody tr").nth(i).getByRole("button");
const keyOf = async (page: Page, i: number) => (await records(page).locator("tbody tr").nth(i).getAttribute("data-key"))!;

async function openRecords(page: Page) {
  await open(page, "/decode");
  const name = (await page.locator("section[aria-label=Map] li button span.mono-sm").first().innerText()).trim();
  await field(page).fill(name);
  const projects = Number((await page.getByRole("listbox").getByText(/^Projects\s*\d+/).innerText()).match(/\d+/)![0]);
  // Past the project options to the first dataset option, then open it.
  for (let i = 0; i < Math.min(projects, 6); i++) await field(page).press("ArrowDown");
  await field(page).press("Enter");
  await expect(records(page).locator("tbody tr").nth(1)).toBeVisible(SERVER_RENDER);
}

test("full screen, pane at bottom: the summary opens beside the table, swaps, and Esc closes it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openRecords(page);
  await page.getByRole("button", { name: "Full screen" }).click();
  await page.getByRole("button", { name: "Pane at bottom" }).click();

  const first = await keyOf(page, 0);
  await rowButton(page, 0).click();
  await expect(summary(page)).toContainText(first);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(summary(page).getByRole("heading", { name: "Record summary" })).toBeFocused();
  await expect(rowButton(page, 0)).toHaveAttribute("aria-current", "true");
  // A record seeded at genesis (summary networks, design/11) has an Origin instead of a create transaction.
  await expect(summary(page).getByText("Create transaction").or(summary(page).getByText("None: seeded at genesis"))).toBeVisible();

  // Beside the table, right of it, and never taller than the pane that holds them.
  const table = (await records(page).boundingBox())!;
  const panel = (await summary(page).boundingBox())!;
  const pane = (await records(page).locator("xpath=ancestor::aside").boundingBox())!;
  expect(panel.x).toBeGreaterThan(table.x + table.width - 1);
  expect(panel.y + panel.height).toBeLessThanOrEqual(pane.y + pane.height + 1);
  expect(panel.y).toBeGreaterThanOrEqual(pane.y);

  // Another row swaps the summary.
  const second = await keyOf(page, 1);
  await records(page).locator("tbody tr").nth(1).locator("td").first().click();
  await expect(summary(page)).toContainText(second);
  await expect(rowButton(page, 1)).toHaveAttribute("aria-current", "true");
  await expect(rowButton(page, 0)).not.toHaveAttribute("aria-current", "true");

  // Esc closes the summary only: full screen stays, and focus is back on the row.
  await page.keyboard.press("Escape");
  await expect(summary(page)).toHaveCount(0);
  await expect(rowButton(page, 1)).toBeFocused();
  await expect(page.getByRole("button", { name: "Exit full screen" })).toBeVisible();
});

test("page layout, pane at side: the summary takes the pane, Enter opens it, Close returns to the row", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openRecords(page);
  const first = await keyOf(page, 0);
  await rowButton(page, 0).focus();
  await page.keyboard.press("Enter");
  await expect(summary(page)).toContainText(first);
  await expect(records(page)).toBeHidden();
  await summary(page).getByRole("button", { name: "Close the record summary" }).click();
  await expect(summary(page)).toHaveCount(0);
  await expect(records(page)).toBeVisible();
  await expect(rowButton(page, 0)).toBeFocused();
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("the summary fills the pane's width and nothing overflows", async ({ page }) => {
    await openRecords(page);
    await rowButton(page, 0).click();
    await expect(summary(page)).toBeVisible();
    const panel = (await summary(page).boundingBox())!;
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(375);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

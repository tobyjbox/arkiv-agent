import { expect, type Page, test } from "@playwright/test";
import { open, SERVER_RENDER } from "./open";

// T39 (A35): the splitter between the records table and the record summary. Same dataset pick as
// record-summary.e2e.ts: the first project's first dataset, through the map search.
const field = (page: Page) => page.getByRole("combobox", { name: "Find a project or dataset on the map" });
const records = (page: Page) => page.getByRole("region", { name: "Live records" });
const summary = (page: Page) => page.getByRole("region", { name: "Record summary" });
const handle = (page: Page) => page.getByRole("separator", { name: /records and the summary/ });
const widthOf = async (page: Page) => Math.round((await summary(page).boundingBox())!.width);
const value = async (page: Page) => Number(await handle(page).getAttribute("aria-valuenow"));

async function openSummary(page: Page) {
  await open(page, "/decode");
  const name = (await page.locator("section[aria-label=Map] li button span.mono-sm").first().innerText()).trim();
  await field(page).fill(name);
  const projects = Number((await page.getByRole("listbox").getByText(/^Projects\s*\d+/).innerText()).match(/\d+/)![0]);
  for (let i = 0; i < Math.min(projects, 6); i++) await field(page).press("ArrowDown");
  await field(page).press("Enter");
  await expect(records(page).locator("tbody tr").first()).toBeVisible(SERVER_RENDER);
  await page.getByRole("button", { name: "Full screen" }).click();
  await page.getByRole("button", { name: "Pane at bottom" }).click();
  await records(page).locator("tbody tr").first().getByRole("button").click();
  await expect(summary(page)).toBeVisible();
}

test("pane at bottom: drag and keys resize the summary within limits, and a reload keeps the width", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSummary(page);
  await expect(handle(page)).toHaveAttribute("aria-orientation", "vertical");
  const min = Number(await handle(page).getAttribute("aria-valuemin"));
  const max = Number(await handle(page).getAttribute("aria-valuemax"));
  expect(min).toBe(280);
  expect(await widthOf(page)).toBe(await value(page));

  // Drag 120 px left: the summary grows by about that much.
  const start = await value(page);
  const h = (await handle(page).boundingBox())!;
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2 - 120, h.y + h.height / 2, { steps: 6 });
  await page.mouse.up();
  expect(Math.abs((await value(page)) - (start + 120))).toBeLessThanOrEqual(2);
  expect(await widthOf(page)).toBe(await value(page));

  // Keys: 16 px, Shift 64 px, End and Home to the limits.
  await handle(page).focus();
  const before = await value(page);
  await page.keyboard.press("ArrowRight");
  expect(await value(page)).toBe(before - 16);
  await page.keyboard.press("Shift+ArrowLeft");
  expect(await value(page)).toBe(before - 16 + 64);
  await page.keyboard.press("End");
  expect(await value(page)).toBe(min);
  await page.keyboard.press("Home");
  expect(await value(page)).toBe(max);
  await page.keyboard.press("ArrowRight");
  const kept = await value(page);

  // Reload: the width is remembered for this layout.
  await page.reload();
  await openSummary(page);
  await expect.poll(() => value(page)).toBe(kept);
  expect(await widthOf(page)).toBe(kept);

  // Double-click resets to the default.
  await handle(page).dblclick();
  expect(await value(page)).toBeLessThanOrEqual(440);
});

test("narrow pane: the summary takes the full width and the handle is hidden", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "/decode");
  const name = (await page.locator("section[aria-label=Map] li button span.mono-sm").first().innerText()).trim();
  await field(page).fill(name);
  const projects = Number((await page.getByRole("listbox").getByText(/^Projects\s*\d+/).innerText()).match(/\d+/)![0]);
  for (let i = 0; i < Math.min(projects, 6); i++) await field(page).press("ArrowDown");
  await field(page).press("Enter");
  await expect(records(page).locator("tbody tr").first()).toBeVisible(SERVER_RENDER);
  await records(page).locator("tbody tr").first().getByRole("button").click();
  await expect(summary(page)).toBeVisible();
  await expect(page.getByTestId("summary-splitter")).toBeHidden();
});

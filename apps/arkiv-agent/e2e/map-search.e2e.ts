import { expect, type Page, test } from "@playwright/test";
import { open } from "./open";

// Search on the decode map (T16, A18). The project names come from this checkout's index, so the test
// reads one off the "Pick a project" list rather than naming one.
const field = (page: Page) => page.getByRole("combobox", { name: "Find a project or dataset on the map" });
const pane = (page: Page) => page.locator("section[aria-label=Map] h2").last();
// Scoped to the visible map region: a hidden streamed copy of the page can briefly sit beside it.
const announcer = (page: Page) => page.getByRole("region", { name: "Map" }).getByTestId("map-search-announcer");

async function firstProject(page: Page) {
  await open(page, "/decode");
  const name = (await page.locator("section[aria-label=Map] li button span.mono-sm").first().innerText()).trim();
  expect(name.length).toBeGreaterThan(2);
  return name;
}

test("typing part of a known project's name and pressing Enter selects it and zooms to it", async ({ page }) => {
  const name = await firstProject(page);
  // Part of the name, in the wrong case: the match ignores case.
  const part = name.slice(0, Math.max(3, Math.ceil(name.length / 2))).toUpperCase();
  await field(page).fill(part);
  const list = page.getByRole("listbox", { name: "Matches on the map" });
  await expect(list).toBeVisible();
  await expect(list.getByText(/^Projects\s*\d+/)).toBeVisible();
  await expect(list.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  await field(page).press("Enter");
  await expect(list).toBeHidden();
  await expect(page.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  await expect(pane(page)).toHaveText(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  await expect(announcer(page)).toHaveText(/^Zoomed to /);
});

test("No match, arrows to a dataset, Esc clears and keeps focus", async ({ page }) => {
  const name = await firstProject(page);
  await field(page).fill("zz-no-such-name-zz");
  await expect(page.getByRole("listbox").getByText("No match", { exact: true })).toBeVisible();
  await expect(announcer(page)).toHaveText("No match.");
  await field(page).press("Escape");
  await expect(field(page)).toHaveValue("");
  await expect(field(page)).toBeFocused();
  await expect(page.getByRole("listbox")).toBeHidden();

  // A project's datasets match on its name too: the first dataset option, by keyboard.
  await field(page).fill(name);
  const options = page.getByRole("listbox").getByRole("option");
  const projects = Number((await page.getByRole("listbox").getByText(/^Projects\s*\d+/).innerText()).match(/\d+/)![0]);
  const shown = Math.min(projects, 6);
  for (let i = 0; i < shown; i++) await field(page).press("ArrowDown");
  const dataset = options.nth(shown);
  await expect(dataset).toHaveAttribute("aria-selected", "true");
  const label = (await dataset.locator("span").first().innerText()).trim();
  await field(page).press("Enter");
  await expect(pane(page)).toHaveText(label);
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("the field sits above the map, 44 px tall, and nothing overflows", async ({ page }) => {
    await open(page, "/decode");
    const box = (await field(page).boundingBox())!;
    const map = (await page.getByRole("img", { name: /3D map/ }).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThanOrEqual(map.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

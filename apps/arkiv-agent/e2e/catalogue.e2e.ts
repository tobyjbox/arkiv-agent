import { expect, type Page, test } from "@playwright/test";
import { open, SERVER_RENDER, at, NETWORK } from "./open";

/** Fails the test on any console error (hydration mismatches surface here). */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  // Real Chrome asks for /favicon.ico, which the app does not serve: not an app error.
  page.on("console", (m) => m.type() === "error" && !m.location().url.endsWith("/favicon.ico") && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("catalogue list renders live data, filters through the URL, and syncs", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/catalogue");
  // Scope to #main: until streaming finishes, React keeps a hidden copy of streamed HTML in <body>.
  const main = page.locator("#main");
  await expect(main.getByRole("heading", { level: 1, name: "Data catalogue" })).toBeVisible();
  await expect(main.locator(".label", { hasText: "Live records" })).toBeVisible();
  const rows = main.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  // Any age: the index may be a static copy with no watcher running ("Synced 3 min ago").
  await expect(page.getByText(/Synced .+ ago/).filter({ visible: true })).toBeVisible();
  await expect(main.getByRole("checkbox", { name: /^Hide load generators/ })).toBeChecked();

  const firstName = (await rows.first().locator("td").first().locator(".font-mono").first().textContent())!.trim();
  await main.getByPlaceholder("Search datasets, attributes, projects…").fill(firstName);
  await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(firstName).replace(/%20/g, "\\+")}`), SERVER_RENDER);
  await expect(rows.first()).toContainText(firstName);
  expect(errors).toEqual([]);
});

test("catalogue renders a bounded page and searches datasets beyond it", async ({ page }) => {
  await open(page, "/catalogue");
  const main = page.locator("#main");
  const rows = main.locator("tbody tr");
  const pages = main.getByRole("navigation", { name: "Catalogue pages" });
  await expect(rows.first()).toBeVisible();
  // One page holds 50; a network with fewer datasets has no second page to bound or search (Sorbet: 5).
  test.skip(await rows.count() < 50 && await pages.count() === 0, "fewer than 50 datasets on this network: no second page");
  await expect(rows).toHaveCount(50);
  const first = await rows.first().locator("a").first().getAttribute("href");
  await pages.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/(?:\?|&)page=2(?:&|$)/, SERVER_RENDER);
  await expect(pages).toContainText("Page 2 of");
  const later = rows.first().locator("a").first();
  await expect(later).not.toHaveAttribute("href", first!);
  const laterHref = (await later.getAttribute("href"))!;
  const laterName = (await later.textContent())!.trim();
  await page.reload();
  await expect(pages).toContainText("Page 2 of");
  await expect(rows.first().locator("a").first()).toHaveAttribute("href", laterHref);
  await main.getByRole("textbox", { name: "Search datasets" }).fill(laterName);
  await expect(page).toHaveURL(/(?:\?|&)q=/, SERVER_RENDER);
  await expect(page).not.toHaveURL(/(?:\?|&)page=2(?:&|$)/);
  await expect(rows.locator(`a[href="${laterHref}"]`).first()).toBeVisible(SERVER_RENDER);
});

test("Hide load generators turns off and back on, through the URL (T02, A48)", async ({ page }) => {
  await open(page, "/catalogue");
  const main = page.locator("#main");
  const hide = main.getByRole("checkbox", { name: /^Hide load generators/ });
  const count = main.getByText(/^[\d,]+ datasets$/);
  const datasets = async () => Number((await count.textContent())!.replace(/\D/g, ""));
  await expect(hide).toBeChecked();
  const hidden = await datasets();
  const label = (await hide.locator("xpath=..").textContent())!;
  const generators = Number(label.match(/· ([\d,]+)/)?.[1]?.replace(/,/g, "") ?? 0);

  await hide.uncheck();
  await expect(page).toHaveURL(/(?:\?|&)lg=1(?:&|$)/, SERVER_RENDER);
  await expect(hide).not.toBeChecked();
  await expect.poll(datasets, SERVER_RENDER).toBe(hidden + generators);

  await hide.check();
  await expect(page).not.toHaveURL(/(?:\?|&)lg=1(?:&|$)/, SERVER_RENDER);
  await expect(hide).toBeChecked();
  await expect.poll(datasets, SERVER_RENDER).toBe(hidden);
});

test("the command palette fetches compact search rows and opens a dataset", async ({ page }) => {
  await open(page, "/catalogue");
  const response = page.waitForResponse((r) => {
    const url = new URL(r.url());
    return url.pathname === "/api/catalogue" && url.searchParams.get("view") === "search";
  });
  await page.keyboard.press("Control+k");
  const search = await response;
  expect(search.ok()).toBe(true);
  const { rows } = await search.json();
  const first = rows[0];
  expect(Object.keys(first).sort()).toEqual(["fields", "id", "name", "project"]);
  expect(first.fields.every((field: unknown) => typeof field === "string")).toBe(true);
  const palette = page.getByRole("dialog", { name: "Search datasets and commands" });
  await palette.getByRole("combobox").fill(first.name);
  await palette.getByText(first.name, { exact: true }).first().click();
  await expect(page).toHaveURL(new RegExp(`/catalogue/${first.id}(\\?|$)`), SERVER_RENDER);
});

test("dataset detail shows schema, activity, records and a runnable snippet", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(at("/catalogue"));
  // Open the first row's link directly: live updates can reorder rows between finding and clicking one.
  const href = await page.locator("#main tbody tr").first().locator("a").first().getAttribute("href");
  await open(page, href!);
  await expect(page).toHaveURL(/\/catalogue\/[0-9a-f]{12}(\?|$)/);
  const datasetName = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
  const inference = page.locator('#main header [title^="≈ "]:visible').first();
  const inferredName = await inference.count() ? (await inference.getAttribute("title"))?.split(" · ")[0] : null;
  const title = [inferredName, datasetName, NETWORK.name, "ArkivAgent"].filter(Boolean).join(" · ");
  await expect(page).toHaveTitle(title);
  // A dataset seeded at genesis (summary networks, design/11) shows "Records", not "Recent records".
  for (const name of ["Schema", "Activity", NETWORK.genesisSeeded ? /^(Recent records|Records)$/ : "Recent records", "Read this dataset"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await page.getByRole("tab", { name: "Query string" }).click();
  await expect(page.locator("#main pre code").filter({ visible: true })).toContainText(/=|EXISTS|STARTSWITH/);
  expect(errors).toEqual([]);
});

test("a record opens from the dataset page's records list, and closes back to its button (QA T04 D5)", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(at("/catalogue"));
  const href = await page.locator("#main tbody tr").first().locator("a").first().getAttribute("href");
  await open(page, href!);
  const button = page.getByRole("button", { name: /^Open record/ }).first();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(page.getByRole("heading", { name: "Record summary" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Attributes", exact: false })).toBeVisible(SERVER_RENDER);
  await page.getByRole("button", { name: "Close the record summary" }).click();
  await expect(page.getByRole("heading", { name: "Record summary" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Open record/ }).first()).toBeFocused();
  expect(errors).toEqual([]);
});

test("on a 375 px screen the nav stays on one line and the sync indicator keeps its words", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "/catalogue");
  for (const link of await page.getByRole("navigation", { name: "Main" }).getByRole("link").all()) {
    const box = (await link.boundingBox())!;
    expect(box.height).toBeLessThan(48);
  }
  await expect(page.locator("header").getByText(/^(Synced|Retrying ·|Not updating ·) .+ ago$|^Sync paused|blocks behind$/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("unknown dataset shows the not-found panel", async ({ page }) => {
  await page.goto(at("/catalogue/000000000000"));
  await expect(page.getByText("This dataset isn't in the catalogue")).toBeVisible();
});

test("change feed hands out a cursor and accepts it back", async ({ request }) => {
  const first = await (await request.get(at("/api/changes"))).json();
  expect(first).toMatchObject({ reset: true });
  const next = await (await request.get(at(`/api/changes?since=${first.cursor}`))).json();
  expect(next.reset).toBe(false);
  expect(Number(next.indexedBlock)).toBeGreaterThan(0);
});

test("the dataset list scrolls in its own pane: the page stays bounded and the header stays put (A04)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/catalogue");
  const pane = page.locator("#main").getByRole("region", { name: "Datasets" });
  const rows = pane.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  test.skip(await rows.count() < 20, "too few datasets on this network to need scrolling");
  const size = await pane.evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight }));
  expect(size.scroll, "enough datasets to need scrolling").toBeGreaterThan(size.client);
  expect(size.client).toBeLessThanOrEqual(800);
  // Hundreds of rows used to make the page tens of thousands of pixels tall.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(2 * 800);

  // Scrolled down to it, the whole pane fits on screen; scrolling it moves the rows, not the header.
  await pane.evaluate((el) => el.scrollIntoView({ block: "end" }));
  const header = pane.locator("thead th").first();
  await expect(header).toBeInViewport();
  const headerTop = (await header.boundingBox())!.y;
  await pane.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(rows.last()).toBeInViewport();
  expect((await header.boundingBox())!.y).toBeCloseTo(headerTop, 0);
  await expect(header).toBeInViewport();

  // Keyboard: the pane takes focus and scrolls; a row link inside it still opens the dataset.
  await pane.evaluate((el) => el.scrollTo(0, 0));
  await pane.focus();
  await page.keyboard.press("End");
  await expect.poll(() => pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await rows.last().getByRole("link").click();
  await expect(page).toHaveURL(/\/catalogue\/[0-9a-f]+(\?|$)/, SERVER_RENDER);
});

test("on a 375 px screen the list pane scrolls sideways inside itself, never the page (A04)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "/catalogue");
  const pane = page.locator("#main").getByRole("region", { name: "Datasets" });
  await expect(pane.locator("tbody tr").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  test.skip(await pane.locator("tbody tr").count() < 20, "too few datasets on this network to need scrolling");
  const size = await pane.evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight }));
  expect(size.scroll).toBeGreaterThan(size.client);
  await pane.evaluate((el) => el.scrollTo(el.scrollWidth, 0));
  expect(await pane.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});

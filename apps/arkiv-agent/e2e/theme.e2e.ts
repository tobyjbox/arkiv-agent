import { expect, type Page, test } from "@playwright/test";
import { at, open } from "./open";

// The theme switch (design/09-light-theme.md §3, checks 1 to 9). Charts and the decode panel take
// their colours from CSS tokens, so a change of <html data-theme> repaints them with no reload.
const PAGES = ["/catalogue", "/insights", "/financials", "/ask", "/decode"];
const theme = (page: Page) => page.locator("html").getAttribute("data-theme");
const canvasBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const button = (page: Page) => page.getByTestId("theme-button");

test.describe("OS on light", () => {
  test.use({ colorScheme: "light" });
  test("no cookie renders dark on each page, and a garbage cookie too (checks 1, 5)", async ({ page, context }) => {
    for (const path of [...PAGES, "/catalogue?network=nowhere"]) {
      await page.goto(at(path));
      expect(await theme(page), path).toBe("dark");
    }
    await context.addCookies([{ name: "theme", value: "<script>", url: page.url() }]);
    await page.reload();
    expect(await theme(page)).toBe("dark");
  });

  test("Match system follows the OS, live, with no reload (check 3)", async ({ page }) => {
    await open(page, "/catalogue");
    await button(page).click();
    await page.getByRole("menuitemradio", { name: /Match system/ }).click();
    const light = await canvasBg(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => canvasBg(page)).not.toBe(light);
    expect(await theme(page)).toBe("system");
  });
});

test("choosing Light sets the cookie; reload, new tab and direct link open light from the first byte (check 2)", async ({ page, context }) => {
  await open(page, "/catalogue");
  const dark = await canvasBg(page);
  await button(page).click();
  await page.getByRole("menuitemradio", { name: /Light/ }).click();
  expect((await context.cookies()).find((c) => c.name === "theme")?.value).toBe("light");
  expect(await canvasBg(page)).not.toBe(dark);
  // The server's first byte already says light: no script decides it later.
  const html = await (await page.request.get(at("/insights"))).text();
  expect(html).toMatch(/<html[^>]*data-theme="light"/);
  const tab = await context.newPage();
  await tab.goto(at("/financials"));
  expect(await theme(tab)).toBe("light");
});

test("no theme in any URL, link or redirect (check 4)", async ({ page, context }) => {
  await context.addCookies([{ name: "theme", value: "light", url: "http://localhost" }]);
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  for (const path of PAGES) {
    await open(page, path);
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    for (const href of hrefs) expect(href, `${path} → ${href}`).not.toMatch(/theme=/);
  }
  expect(urls.filter((u) => /[?&]theme=/.test(u))).toEqual([]);
});

test("at 400 px and wider the button sits between ⌘K and sync, 44 px hit area, icon per theme (check 6)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/catalogue");
  const x = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!.x;
  const order = [await x(page.getByRole("button", { name: /Search/ })), await x(button(page)), await x(page.locator("[title^='Last index sync']"))];
  expect(order[0]!).toBeLessThan(order[1]!);
  expect(order[1]!).toBeLessThan(order[2]!);
  const box = (await button(page).boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  for (const [dx, dy] of [[-21.5, 0], [21.5, 0], [0, -21.5], [0, 21.5]]) {
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest("[data-testid=theme-button]") !== null, [cx + dx!, cy + dy!])).toBe(true);
  }
  await expect(button(page)).toHaveAccessibleName("Theme: Dark. Change theme");
  const moon = await button(page).innerHTML();
  await button(page).click();
  await page.getByRole("menuitemradio", { name: /Light/ }).click();
  await expect(button(page)).toHaveAccessibleName("Theme: Light. Change theme");
  expect(await button(page).innerHTML()).not.toBe(moon);
  await page.setViewportSize({ width: 400, height: 800 });
  await expect(button(page)).toBeVisible();
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("no top-bar button, nothing overflows; the footer and ⌘K change the theme (check 7, A21)", async ({ page }) => {
    await open(page, "/catalogue");
    await expect(button(page)).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    const light = page.getByTestId("theme-footer").getByRole("radio", { name: "Light" });
    expect((await light.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await light.click();
    expect(await theme(page)).toBe("light");
    // Footer radiogroup: arrows move and choose.
    await page.keyboard.press("ArrowRight");
    expect(await theme(page)).toBe("system");
    await expect(page.getByTestId("theme-footer").getByRole("radio", { name: "System" })).toBeFocused();
    await page.keyboard.press("Control+k");
    await page.getByRole("option", { name: "Switch to dark theme" }).click();
    expect(await theme(page)).toBe("dark");
    await expect(page.getByTestId("theme-footer").getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("400 px and wider", () => {
  test.use({ viewport: { width: 400, height: 800 } });
  test("the header button is the one theme control: no footer row (A19)", async ({ page }) => {
    await open(page, "/catalogue");
    await expect(button(page)).toBeVisible();
    await expect(page.getByTestId("theme-footer")).toBeHidden();
  });
});

test("keyboard only: open, move, choose, Esc; focus returns; announced (check 8)", async ({ page }) => {
  await open(page, "/catalogue");
  await button(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu", { name: "Theme" })).toBeVisible();
  await expect(page.getByRole("menuitemradio", { name: /Dark/ })).toBeFocused();
  await expect(page.getByRole("menuitemradio", { name: /Dark/ })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitemradio", { name: /Match system/ })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitemradio", { name: /Match system/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(button(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(button(page)).toBeFocused();
  expect(await theme(page)).toBe("light");
  await expect(page.getByTestId("theme-announcer")).toHaveText("Light theme on.");
});

test("switching applies without a reload; charts repaint in the new values (check 9)", async ({ page }) => {
  await open(page, "/catalogue");
  await page.evaluate(() => { (window as unknown as { marker: number }).marker = 1; });
  const stroke = () => page.locator("#main svg [stroke*='series-1']").first().evaluate((p) => getComputedStyle(p).stroke);
  const before = await stroke();
  await button(page).click();
  await page.getByRole("menuitemradio", { name: /Light/ }).click();
  await expect.poll(stroke).not.toBe(before);
  expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
});

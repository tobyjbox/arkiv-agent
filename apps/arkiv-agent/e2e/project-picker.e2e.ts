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

// Folding domains (T41, A38): each heading is a disclosure, and one control folds or opens them all.
test("a heading folds its domain from the keyboard, Collapse all folds every domain, and the state lasts for the session", async ({ page }) => {
  await open(page, "/decode");
  await toggle(page, "By domain").click();
  const domains = page.getByTestId("picker-domains");
  const heads = domains.locator("h3 button");
  const first = heads.first();
  const group = domains.locator("section").first();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  // Heard as "AI agents and compute, 32 projects, collapsed": the name, the count, then the state.
  await expect(first).toHaveAccessibleName(/^\S.*, \d[\d,]* projects?$/);
  expect(await group.getByRole("listitem").count()).toBeGreaterThan(0);

  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "false");
  await expect(first).toBeFocused();
  await expect(group.getByRole("listitem")).toHaveCount(0);
  await expect(group.getByRole("button", { name: /^Show all/ })).toHaveCount(0);
  // Only that domain folded.
  await expect(heads.nth(1)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Space");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(first).toBeFocused();
  expect(await group.getByRole("listitem").count()).toBeGreaterThan(0);

  const all = domains.getByRole("button", { name: /^(Collapse|Expand) all$/ });
  await expect(all).toHaveText("Collapse all");
  await all.click();
  await expect(all).toHaveText("Expand all");
  for (const state of await heads.evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-expanded")))) expect(state).toBe("false");
  await expect(domains.getByRole("listitem")).toHaveCount(0);

  // Remembered for the session: a reload keeps every domain folded.
  await page.reload();
  await expect(toggle(page, "By domain")).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveText("Expand all");
  await expect(domains.getByRole("listitem")).toHaveCount(0);

  // Opening one domain by hand means not all are folded: the control offers Collapse all again.
  await first.click();
  await expect(all).toHaveText("Collapse all");
  await all.click();
  await expect(all).toHaveText("Expand all");
  await all.click();
  await expect(all).toHaveText("Collapse all");
  for (const state of await heads.evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-expanded")))) expect(state).toBe("true");
});

// Where the By domain view's parts sit (A32): headings without a dot, their text at the rows' dot edge,
// a rule between groups, 8 px to the first row, and "Show all" in line with the project names.
async function measure(page: Page) {
  return page.getByTestId("picker-domains").evaluate((root) => {
    const textLeft = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().left; };
    const sections = [...root.querySelectorAll("section")];
    const withShowAll = sections.find((s) => s.querySelector(":scope > button"))!;
    const [first, second] = sections;
    const firstRow = first!.querySelector("li button")!;
    const dot = firstRow.querySelector("span[aria-hidden]")!.getBoundingClientRect();
    const h3 = first!.querySelector("h3")!;
    const count = h3.querySelector("[aria-label]")!;
    const beforeSecond = first!.lastElementChild!.getBoundingClientRect().bottom;
    return {
      headerDots: root.querySelectorAll("h3 .rounded-full").length,
      headerTextX: textLeft(h3.firstElementChild!), dotX: dot.left,
      showAllX: textLeft(withShowAll.querySelector(":scope > button")!), nameX: textLeft(withShowAll.querySelector("li button .mono-sm")!),
      headerToRow: firstRow.getBoundingClientRect().top - h3.getBoundingClientRect().bottom,
      firstRule: getComputedStyle(first!).borderTopWidth, secondRule: getComputedStyle(second!).borderTopWidth,
      aboveHeader: second!.querySelector("h3")!.getBoundingClientRect().top - beforeSecond,
      headerColor: getComputedStyle(h3).color, tertiary: getComputedStyle(document.documentElement).getPropertyValue("--color-text-tertiary").trim(),
      countRight: count.getBoundingClientRect().right, rowCountRight: firstRow.lastElementChild!.getBoundingClientRect().right,
      countNums: getComputedStyle(count).fontVariantNumeric,
    };
  });
}

for (const theme of ["dark", "light"] as const) {
  test(`By domain headings read as headings, not rows (A32, ${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await open(page, "/decode");
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await toggle(page, "By domain").click();
    const m = await measure(page);
    expect(m.headerDots).toBe(0);
    expect(Math.abs(m.headerTextX - m.dotX)).toBeLessThanOrEqual(1);
    expect(Math.abs(m.showAllX - m.nameX)).toBeLessThanOrEqual(1);
    expect(Math.round(m.headerToRow)).toBe(8);
    expect(m.firstRule).toBe("0px");
    expect(m.secondRule).toBe("1px");
    expect(Math.round(m.aboveHeader)).toBe(25); // 12 px, the 1 px rule, 12 px
    expect(Math.abs(m.countRight - m.rowCountRight)).toBeLessThanOrEqual(1);
    expect(m.countNums).toContain("tabular-nums");
    // The heading's colour is the text.tertiary token, resolved the same way.
    const tertiary = await page.evaluate((v) => { const s = document.createElement("span"); s.style.color = v; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; }, m.tertiary);
    expect(m.headerColor).toBe(tertiary);
  });
}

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

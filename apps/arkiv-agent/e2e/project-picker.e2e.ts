import { expect, type Page, test } from "@playwright/test";
import { at, open, SERVER_RENDER } from "./open";

// The decode project picker's List / By domain toggle (T18, A20).
const picker = (page: Page) => page.getByRole("region", { name: "Map" }).locator("aside");
const toggle = (page: Page, name: "List" | "By domain" | "By writer") => picker(page).getByRole("group", { name: "Show projects as" }).getByRole("button", { name, exact: true });

/**
 * Projects on the map, from By domain's Total row (By domain must be showing). A network with one project
 * (Sorbet) has one domain group and no writer with several projects, so the checks that need two of
 * either skip or adapt there (followups T03); on any network with more they run in full.
 */
async function projectTotal(page: Page): Promise<number> {
  const total = page.getByTestId("picker-domains-total");
  await expect(total).toBeVisible(SERVER_RENDER);
  return Number((await total.locator(":scope > span:last-child").innerText()).replace(/\D/g, ""));
}
const ONE_PROJECT = "one project on this network: no second domain group and no writer with several projects";

test("By writer expands projects in the picker and labels and datasets in Shared Shapes", async ({ page }) => {
  await open(page, "/decode");
  const choices = picker(page).getByRole("group", { name: "Show projects as" });
  await expect(choices.getByRole("button")).toHaveText(["List", "By domain", "By writer"]);
  await toggle(page, "By domain").click();
  test.skip(await projectTotal(page) < 2, ONE_PROJECT);
  const request = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/decode/writers");
  await toggle(page, "By writer").click();
  expect((await request).ok()).toBe(true);
  const writer = picker(page).getByRole("button", { name: /\d[\d,]* projects?$/ }).first();
  await expect(writer).toHaveAttribute("aria-expanded", "false", SERVER_RENDER);
  await writer.focus();
  await writer.press("Enter");
  await expect(writer).toHaveAttribute("aria-expanded", "true");
  await expect(writer.locator("..").locator("ul li").first().getByRole("button")).toBeVisible();
  await page.reload();
  await expect(toggle(page, "By writer")).toHaveAttribute("aria-pressed", "true");

  const shapes = page.getByRole("region", { name: "Record shapes found under more than one project" });
  const modes = shapes.getByRole("group", { name: "Group shared shapes" });
  await expect(modes.getByRole("button", { name: "By shape" })).toHaveAttribute("aria-pressed", "true");
  await modes.getByRole("button", { name: "By writer" }).click();
  const firstGroup = shapes.getByRole("button", { name: /\d[\d,]* project labels?$/ }).first();
  await expect(firstGroup).toBeVisible(SERVER_RENDER);
  const countText = (await firstGroup.getByText(/^[\d,]+ project labels?$/).textContent())!;
  const count = Number(countText.split(" ")[0]!.replaceAll(",", ""));
  await firstGroup.click();
  const list = firstGroup.locator("..").locator(":scope > ul");
  await expect(list.locator(":scope > li")).toHaveCount(count);
  const dataset = list.getByRole("link").first();
  const href = (await dataset.getAttribute("href"))!;
  expect(new URL(href, page.url()).pathname).toMatch(/^\/catalogue\/[0-9a-f]+$/);
  expect(href).toBe(at(href));
  await firstGroup.click();
  await expect(list).toBeHidden();
});

test("By domain groups the projects, Show all opens a group, a click selects, and the choice is remembered", async ({ page }) => {
  await open(page, "/decode");
  await expect(toggle(page, "List")).toHaveAttribute("aria-pressed", "true");
  await toggle(page, "By domain").click();
  await expect(toggle(page, "By domain")).toHaveAttribute("aria-pressed", "true");
  // The intro says what the groups are ordered by (T10, F08-2): live records, not project count.
  await expect(page.getByText("the domain with the most live records first", { exact: false })).toBeVisible();

  const domains = page.getByTestId("picker-domains");
  const groups = domains.locator("section");
  // One project makes one group; more than one project on these networks spans several domains.
  if (await projectTotal(page) < 2) expect(await groups.count()).toBe(1);
  else expect(await groups.count()).toBeGreaterThan(1);
  // Each heading carries its project count; rows show the projects under it, biggest first.
  const first = groups.first();
  const count = Number(await first.locator("h3 [aria-label$=project], h3 [aria-label$=projects]").innerText());
  const rows = first.getByRole("listitem");
  expect(await rows.count()).toBe(Math.min(count, 4));
  const lives = (await rows.locator("button > .caption").allInnerTexts()).map((t) => Number(t.replace(/\D/g, "")));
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

  const firstProject = domains.getByRole("listitem").first().getByRole("button");
  const nameBox = firstProject.locator(":scope > span:nth-child(2)");
  const inferred = nameBox.locator("span.truncate");
  const name = (await (await inferred.count() ? inferred : nameBox).innerText()).trim();
  await firstProject.click();
  await expect(page.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  await expect(picker(page).locator("h2")).toContainText(name);
});

// The Unclear group and the grand total (A56): projects whose purpose couldn't be read come last, as a
// group like the others, and a Total row under it counts every project on the map.
test("By domain ends with the Unclear group and a Total that sums the group counts", async ({ page }) => {
  await open(page, "/decode");
  await toggle(page, "By domain").click();
  const domains = page.getByTestId("picker-domains");
  await expect(picker(page).getByText(/Unclear comes last/)).toBeVisible();
  const heads = domains.locator("h3 button");
  const names = await heads.locator(":scope > span:first-child").allInnerTexts();
  const counts = (await heads.locator(":scope > span:last-child").allInnerTexts()).map((t) => Number(t.replace(/\D/g, "")));
  const total = domains.getByTestId("picker-domains-total");
  await expect(total).toBeVisible();
  expect(Number((await total.locator(":scope > span:last-child").innerText()).replace(/\D/g, ""))).toBe(counts.reduce((a, b) => a + b, 0));
  // Unclear appears at most once, and only last; a network with every purpose read has none.
  const unclear = names.map((n) => n.replace(/,$/, "").trim()).indexOf("Unclear");
  expect(unclear === -1 || unclear === names.length - 1).toBe(true);
  if (unclear === -1) return;
  const group = domains.locator("section").last();
  await expect(group.locator("h3 button")).toHaveAccessibleName(/^Unclear ?, \d[\d,]* projects?$/);
  const row = group.getByRole("listitem").first().getByRole("button");
  await row.click();
  await expect(page.getByRole("button", { name: "Back to the full map" })).toBeVisible();
});

// Folding domains (T41, A38): each heading is a disclosure, and one control folds or opens them all.
test("a heading folds its domain from the keyboard, Collapse all folds every domain, and the state lasts for the session", async ({ page }) => {
  await open(page, "/decode");
  await toggle(page, "By domain").click();
  const total = await projectTotal(page);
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
  // Only that domain folded (when there is a second one).
  if (total > 1) await expect(heads.nth(1)).toHaveAttribute("aria-expanded", "true");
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
    const projectName = withShowAll.querySelector("li button > span:nth-child(2)")!;
    return {
      headerDots: root.querySelectorAll("h3 .rounded-full").length,
      headerTextX: textLeft(h3.firstElementChild!), dotX: dot.left,
      showAllX: textLeft(withShowAll.querySelector(":scope > button")!), nameX: textLeft(projectName.firstElementChild?.firstElementChild ?? projectName),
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
    test.skip(await projectTotal(page) < 2, ONE_PROJECT);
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
  test("44 px targets and no overflow across picker views", async ({ page }) => {
    await open(page, "/decode");
    let total = 0;
    for (const mode of ["List", "By domain", "By writer"] as const) {
      const writers = mode === "By writer" && page.waitForResponse((r) => new URL(r.url()).pathname === "/api/decode/writers");
      await toggle(page, mode).click();
      if (mode === "By domain") total = await projectTotal(page);
      // One project has no writer group to wait for: wait for the writers response instead.
      if (writers && total < 2) expect((await writers).ok()).toBe(true);
      else if (mode === "By writer") await expect(picker(page).getByRole("button", { name: /\d[\d,]* projects?$/ }).first()).toBeVisible(SERVER_RENDER);
      const heights = await picker(page).getByRole("button").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height));
      expect(Math.min(...heights), mode).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), mode).toBeLessThanOrEqual(375);
    }
  });
});

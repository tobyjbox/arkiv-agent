import { expect, type Page, test } from "@playwright/test";
import { open } from "./open";

// Project Name Inferred on Arkiv-Decode (T34, design/10 rows 13, 14, 23 and QA 1, 2, 8, 9, 10, 18). Which
// projects get a name depends on this checkout's index, so the tests pick the first inferred row they find
// and skip when the index has none (an index built before T32, or a network without unlabelled projects).
const picker = (page: Page) => page.getByRole("region", { name: "Map" }).locator("aside");
const inferredRows = (page: Page) => page.getByTestId("picker-domains").locator("li button", { hasText: ", inferred name" });

async function byDomain(page: Page) {
  await open(page, "/decode");
  await picker(page).getByRole("group", { name: "Show projects as" }).getByRole("button", { name: "By domain" }).click();
  // Every group open: an inferred project can sit below the four largest of its domain.
  const more = page.getByTestId("picker-domains").getByRole("button", { name: /^Show all \d+/ });
  while (await more.count()) await more.first().click();
  const count = await inferredRows(page).count();
  test.skip(count === 0, "This index has no project with an inferred name");
}

test("picker rows mark an inferred name with ≈ and the tag; the pane shows evidence, the wallet and a wallet link", async ({ page }) => {
  await byDomain(page);
  const row = inferredRows(page).first();
  const text = await row.innerText();
  expect(text.startsWith("≈")).toBe(true);
  await expect(row.getByText("inferred", { exact: true })).toBeVisible();
  // Never bare: the name's accessible text says it is inferred.
  await expect(row).toContainText(", inferred name");
  const name = text.split("\n")[1]!.trim();

  await row.click();
  const pane = picker(page);
  await expect(pane.locator("h2")).toContainText(name);
  await expect(pane.locator("h2")).toContainText("≈");
  await expect(pane.getByRole("button", { name: "Inferred name: show evidence" })).toBeVisible();
  // Inline under the name (the tag's tooltip holds a hidden copy of the same words).
  await expect(pane.locator("p", { hasText: "Inferred names can change as the project writes more data." })).toBeVisible();
  // The wallet, or the unreadable label it stands in for (A34), one step away.
  await expect(pane.getByRole("button", { name: /^Copy (wallet address|label)$/ })).toBeVisible();
  // Links use the wallet or label, never the guessed name (design/10 Links).
  await expect(pane.getByRole("link", { name: "Open in the catalogue" })).toHaveAttribute("href", /[?&]project=(0x[0-9a-f]+|[0-9a-f-]{36})/i);
  await expect(page).toHaveTitle(new RegExp(`^≈ ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.* \\(inferred\\) · `));
});

test.describe("375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("the tag gives way, the ≈ and the accessible name stay, nothing overflows", async ({ page }) => {
    await byDomain(page);
    const row = inferredRows(page).first();
    await expect(row.getByText("≈")).toBeVisible();
    await expect(row.getByText("inferred", { exact: true })).toBeHidden();
    await expect(row).toContainText(", inferred name");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

import { expect, type Page, test } from "@playwright/test";
import { mapProjects, ONE_PROJECT, open } from "./open";

// The Decode map's colour key: Hide all / Show all (A44).
const key = (page: Page) => page.getByRole("list", { name: "Show or hide by colour" });
// The switches carry aria-pressed; Hide all and Show all are plain buttons.
const colours = (page: Page) => key(page).locator("button[aria-pressed]:not(:has-text(\"Mostly broken links\"))");
const broken = (page: Page) => key(page).getByRole("button", { name: "Mostly broken links" });
const projectCount = async (page: Page) => Number((await page.getByText(/ projects? · .* datasets? · drag to turn/).filter({ visible: true }).first().innerText()).split(" ")[0]!.replace(/\D/g, ""));

async function pressedStates(page: Page) {
  return colours(page).evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-pressed")));
}

for (const mode of ["Colour by purpose", "Colour by privacy flags"] as const) {
  test(`Hide all hides every colour, one click then shows only that colour, Show all brings them back (${mode})`, async ({ page }) => {
    await open(page, "/decode");
    await page.getByRole("group", { name: "Colour by" }).getByRole("button", { name: mode }).click();
    await expect(key(page)).toBeVisible();
    // Showing one colour apart from the rest needs projects in two colours.
    await expect.poll(() => mapProjects(page)).toBeGreaterThan(0);
    test.skip(await mapProjects(page) < 2, ONE_PROJECT);
    // Everything on: Hide all only.
    await expect(key(page).getByRole("button", { name: "Show all" })).toHaveCount(0);
    await broken(page).click(); // the line switch keeps its own state through Hide all / Show all
    await expect(broken(page)).toHaveAttribute("aria-pressed", "false");

    await key(page).getByRole("button", { name: "Hide all" }).click();
    expect((await pressedStates(page)).every((s) => s === "false")).toBe(true);
    await expect(key(page).getByRole("button", { name: "Hide all" })).toHaveCount(0);
    await expect.poll(() => projectCount(page)).toBe(0);
    await expect(broken(page)).toHaveAttribute("aria-pressed", "false");

    // One colour on: only that colour shows, and both controls are offered.
    const first = colours(page).first();
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
    expect((await pressedStates(page)).filter((s) => s === "true")).toHaveLength(1);
    await expect.poll(() => projectCount(page)).toBeGreaterThan(0);
    await expect(key(page).getByRole("button", { name: "Hide all" })).toBeVisible();
    await expect(key(page).getByRole("button", { name: "Show all" })).toBeVisible();

    await key(page).getByRole("button", { name: "Show all" }).click();
    expect((await pressedStates(page)).every((s) => s === "true")).toBe(true);
    await expect(key(page).getByRole("button", { name: "Show all" })).toHaveCount(0);
    await expect(broken(page)).toHaveAttribute("aria-pressed", "false");
  });
}

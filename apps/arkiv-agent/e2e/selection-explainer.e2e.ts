import { expect, test } from "@playwright/test";
import { open } from "./open";

// "What am I looking at?" while a project is selected on the Decode map (A41).
test("a selected project offers the explainer, named as on the map, with a way into the full Guide", async ({ page }) => {
  await open(page, "/decode");
  const map = page.locator("section[aria-label=Map]");
  await expect(map.getByRole("button", { name: "What am I looking at?" })).toHaveCount(0);
  // Select the first project in the picker, as a reader would.
  await map.locator("aside li button").first().click();
  await expect(map.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  const ask = map.getByRole("button", { name: "What am I looking at?" });
  await ask.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "What am I looking at?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("The big ringed planet is the project, here “");
  await expect(dialog).toContainText("thin grey-blue lines");
  await expect(dialog).toContainText("more than half of a line’s links are broken");
  await dialog.getByRole("button", { name: "Open the full Guide" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("dialog", { name: "How to read Arkiv-Decode" })).toBeVisible();
  // Back from a project, the link goes with the selection.
  await page.keyboard.press("Escape");
  await map.getByRole("button", { name: "Back to the full map" }).click();
  await expect(ask).toHaveCount(0);
});

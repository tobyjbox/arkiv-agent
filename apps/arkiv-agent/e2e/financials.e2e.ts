import { expect, type Page, test } from "@playwright/test";
import { open, SERVER_RENDER } from "./open";

/** No fee model until about 30 fee receipts are indexed (`pnpm fees --network <id>`): an index state, not a feature gap. */
const NO_FEES = "no fee receipts indexed for this network yet (pnpm fees), so there is no calculator";
const hasNoFees = async (page: Page) => (await page.locator("#main").getByText(/Not enough observed fees to estimate yet/).count()) > 0;

test("cost: calculator shows an estimate with its range, keeps inputs in the URL, and the model is explained", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/financials");
  const main = page.locator("#main");
  await expect(main.getByRole("heading", { level: 1, name: "Financials" })).toBeVisible();
  test.skip(await hasNoFees(page), NO_FEES);
  await expect(main.getByText(/^range .+ GLM · .+ GLM per write$/)).toBeVisible();
  await main.getByLabel("Writes per day", { exact: true }).fill("5000");
  await expect(page).toHaveURL(/writes=5000/, SERVER_RENDER);
  // USD needs a live price source, fetched in the background; until then the page says it shows GLM only.
  await expect(main.getByText(/USD amounts use the mainnet GLM price|amounts are (shown )?in GLM only/)).toBeVisible();
  await expect(main.getByRole("img", { name: /Gas used against calldata/ })).toBeVisible();
  await expect(main.getByText(/held-out creates/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("calculator presets update the inputs, estimate and shareable URL", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "/financials");
  await expect(page.locator("#main").getByRole("heading", { level: 1, name: "Financials" })).toBeVisible();
  test.skip(await hasNoFees(page), NO_FEES);
  const calculator = page.getByRole("region", { name: "What would my app cost?" });
  const estimate = calculator.getByText("Estimated fees per 30 days").locator("..").locator("p").nth(1);
  const originalEstimate = await estimate.textContent();

  const writes = calculator.getByLabel("Writes per day", { exact: true });
  await writes.fill("invalid");
  await expect(writes).toHaveAttribute("aria-invalid", "true");
  const writesPresets = calculator.getByRole("group", { name: "Writes per day presets" });
  await expect(writesPresets.getByRole("button")).toHaveText(["10", "50", "100", "1000"]);
  const writesPreset = writesPresets.getByRole("button", { name: "50", exact: true });
  await writesPreset.click();
  await expect(writes).toHaveValue("50");
  await expect(writes).toHaveAttribute("aria-invalid", "false");
  await expect(writesPreset).toHaveAttribute("aria-pressed", "true");
  await expect(calculator.getByRole("slider", { name: "Writes per day (slider)" })).toHaveAttribute("aria-valuetext", "50 writes per day");
  await expect(estimate).not.toHaveText(originalEstimate!);

  await calculator.getByRole("group", { name: "Payload size presets" }).getByRole("button", { name: "1 kB", exact: true }).click();
  await expect(calculator.getByLabel("Payload size", { exact: true })).toHaveValue("1000");
  await calculator.getByRole("group", { name: "Lifetime presets" }).getByRole("button", { name: "1 hour", exact: true }).click();
  await expect(calculator.getByLabel("Lifetime", { exact: true })).toHaveValue("1");
  await expect(calculator.getByLabel("Lifetime unit")).toHaveValue("hours");
  await expect.poll(() => Object.fromEntries(new URL(page.url()).searchParams), SERVER_RENDER)
    .toMatchObject({ writes: "50", payload: "1000", lifetime: "1", unit: "hours" });
  await page.reload();
  await expect(calculator.getByRole("button", { name: "1 hour", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await calculator.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(await calculator.evaluate((el) => el.clientWidth));
});

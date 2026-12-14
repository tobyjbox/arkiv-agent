import { expect, type Page, test } from "@playwright/test";
import { open, SERVER_RENDER } from "./open";

// The project panel's "Appears to be" (classification-enhance S4, T10): every result shows a strength
// word and no percentage; a stage-2 result groups its evidence, a baseline one lists "Words in its names".
const picker = (page: Page) => page.getByRole("region", { name: "Map" }).locator("aside");

type Seen = { measure: string | null; text: string };

/** Opens the n-th project in By domain and reads its purpose section, then goes back to the map. */
async function readProject(page: Page, n: number): Promise<Seen | null> {
  const rows = page.getByTestId("picker-domains").getByRole("listitem");
  if (n >= await rows.count()) return null;
  await rows.nth(n).getByRole("button").click();
  const section = page.getByTestId("purpose-section");
  await expect(section).toBeVisible(SERVER_RENDER);
  const measure = section.getByTestId("purpose-measure");
  // innerText includes the sr-only ", " that separates the measure for screen readers: drop it (T16).
  const seen = { measure: await measure.count() ? (await measure.innerText()).replace(/^[\s,]+/, "").trim() : null, text: await section.innerText() };
  await page.getByRole("button", { name: "Back to the full map" }).click();
  await expect(page.getByTestId("picker-domains")).toBeVisible();
  return seen;
}

test("every result shows a strength word and no percentage; stage-2 evidence is grouped, baseline evidence is its name words", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, "/decode");
  await picker(page).getByRole("group", { name: "Show projects as" }).getByRole("button", { name: "By domain", exact: true }).click();
  let contextual: Seen | null = null;
  let baseline: Seen | null = null;
  // The first rows of each domain: big projects, where stage 2 has most to say. Bounded, so a network
  // without stage-2 results ends quickly.
  for (let n = 0; n < 24 && !(contextual && baseline); n++) {
    const seen = await readProject(page, n);
    if (!seen) break;
    expect(seen.text).not.toMatch(/\d+%/);
    if (seen.measure) expect(seen.measure).toMatch(/^(Strong|Moderate|Weak) evidence$/);
    if (seen.text.includes("Words in its names")) baseline ??= seen;
    else if (seen.measure) contextual ??= seen;
  }
  test.skip(!contextual && !baseline, "no classified project among the first rows on this network");
  if (contextual) {
    expect(contextual.text).toMatch(/In its (names|field names|values|record contents|earlier records)|In related projects/);
  }
  if (baseline) expect(baseline.measure).toMatch(/^(Moderate|Weak) evidence$/);
});

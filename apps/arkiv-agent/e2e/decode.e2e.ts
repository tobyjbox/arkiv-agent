import { expect, type Page, test } from "@playwright/test";
import { NETWORK, open } from "./open";

/**
 * The decode bar (design/07) reads `undecodedLive` from the change feed every 5 s. These tests answer
 * the feed themselves, without asking the server, so each state is fixed and nothing can leave a poll
 * unanswered: a synced index (or one synced `ageS` ago) with a given waiting count. Unchanged feeds
 * bump nothing else on the page.
 */
async function feed(page: Page, state: { waiting: () => number; total?: number; ageS?: number }) {
  await page.route("**/api/changes**", (route) => route.fulfill({
    json: {
      cursor: "0", indexedBlock: "1000000", chainHead: "1000000", lagBlocks: "0", isBehind: false, changes: [], reset: false,
      syncedAt: new Date(Date.now() - (state.ageS ?? 0) * 1_000).toISOString(),
      liveCount: state.total ?? 37_000, undecodedLive: state.waiting(),
    },
  }).catch(() => {})); // the test ended while this poll was in flight
}

/** A change reaches the bar on the next feed poll: up to 5 s, plus the request. */
const NEXT_POLL = { timeout: 15_000 };

const bar = (page: Page) => page.locator("#main section[data-phase]");

test.describe("decode progress bar, full motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("shows decoded / total with progressbar values, and its motion runs", async ({ page }) => {
    await feed(page, { waiting: () => 800 });
    await open(page, "/catalogue");
    await expect(bar(page)).toHaveAttribute("data-phase", "decoding");
    const progress = bar(page).getByRole("progressbar", { name: "Decoding records" });
    await expect(progress).toHaveAttribute("aria-valuenow", "36200");
    await expect(progress).toHaveAttribute("aria-valuemax", "37000");
    await expect(progress).toHaveAttribute("aria-valuetext", "36,200 of 37,000 records decoded, 97.8%");
    await expect(bar(page).getByText("97.8%")).toBeVisible();
    await expect(bar(page).getByLabel("800", { exact: true })).toBeVisible(); // the rolling waiting count
    expect(await bar(page).locator(".decode-spin").evaluate((el) => getComputedStyle(el).animationName)).toBe("decode-spin");
    expect(await bar(page).locator(".decode-sheen").evaluate((el) => getComputedStyle(el).animationName)).toBe("decode-sheen");
  });
});

test("reduced motion: no spin, no sheen, instant fill", async ({ page }) => {
  await feed(page, { waiting: () => 800 });
  await open(page, "/catalogue");
  await expect(bar(page)).toHaveAttribute("data-phase", "decoding");
  expect(await bar(page).locator(".decode-spin").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await expect(bar(page).locator(".decode-sheen")).toBeHidden();
  expect(await bar(page).locator(".decode-move").first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
});

test("first run, paused, caught up (announced, and stays), then a new backlog", async ({ page }) => {
  let waiting = 37_000;
  let ageS = 0;
  await feed(page, { waiting: () => waiting, get ageS() { return ageS; } });
  await open(page, "/catalogue");
  await expect(bar(page)).toHaveAttribute("data-phase", "first-run");
  await expect(bar(page).getByText("Starting to decode · datasets will appear here")).toBeVisible();
  const progress = bar(page).getByRole("progressbar");
  await expect(progress).not.toHaveAttribute("aria-valuenow");
  await expect(progress).toHaveAttribute("aria-valuetext", "Starting to decode 37,000 records");

  waiting = 20_000;
  ageS = 600; // the indexer stopped 10 min ago
  await expect(bar(page)).toHaveAttribute("data-phase", "stale", NEXT_POLL);
  await expect(bar(page).getByText(/Paused while the indexer isn't running · as of \d\d:\d\d/)).toBeVisible();

  waiting = 0;
  ageS = 0;
  // Summary networks decode written records only and say so (design/11).
  const noun = NETWORK.genesisSeeded ? "written records" : "records";
  await expect(bar(page).getByText(`All ${noun} decoded`, { exact: true })).toBeVisible(NEXT_POLL);
  await expect(page.locator("#main p.sr-only[aria-live=polite]")).toHaveText(`All ${noun} decoded.`);
  // It stays at 100% rather than collapsing (it used to go after a 3 s hold).
  await page.waitForTimeout(4_000);
  await expect(bar(page)).toHaveAttribute("data-phase", "caught-up");
  await expect(bar(page).getByText("100%", { exact: true })).toBeVisible();

  waiting = 3; // new records arrive: below 100% until they're decoded, then full again
  await expect(bar(page).getByText("99.9%", { exact: true })).toBeVisible(NEXT_POLL);
  // 3 of 37,000 waiting is under 50 records: "Nearly done" in design/07's phase table.
  await expect(bar(page)).toHaveAttribute("data-phase", "nearly-done");
  waiting = 0;
  await expect(bar(page)).toHaveAttribute("data-phase", "caught-up", NEXT_POLL);
});

test("at 375 px: short label and percent, then decoded / total", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await feed(page, { waiting: () => 800 });
  await open(page, "/catalogue");
  await expect(bar(page)).toHaveAttribute("data-phase", "decoding");
  await expect(bar(page).getByText("Decoding", { exact: true })).toBeVisible();
  await expect(bar(page).getByRole("progressbar", { name: "Decoding", exact: true })).toHaveAttribute("aria-valuenow", "36200");
  await expect(bar(page).getByText("36,200 / 37,000", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

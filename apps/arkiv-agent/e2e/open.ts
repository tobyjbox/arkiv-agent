import { expect, type Page } from "@playwright/test";
import { type NetworkId, onNetwork } from "../lib/network";

/** The network the page suites run on: the one this checkout has an index for (default Tiramisu). */
export const E2E_NETWORK = (process.env.E2E_NETWORK ?? "tiramisu") as NetworkId;
/** `path` on E2E_NETWORK, for pages and API requests alike. */
export const at = (path: string) => onNetwork(path, E2E_NETWORK);

/** Waits that end on a server re-render (pulse, cost, a filtered list): seconds under parallel test load. */
export const SERVER_RENDER = { timeout: 20_000 };

/**
 * Opens a page and waits until React has hydrated it: the sync indicator leaves "Checking sync" in an
 * effect. Clicks and typing before that land on the server's HTML and are lost.
 */
export async function open(page: Page, path: string) {
  await page.goto(at(path));
  await expect(page.locator("header").getByText("Checking sync")).toHaveCount(0, SERVER_RENDER);
}

import { expect, type Page } from "@playwright/test";
import { DEFAULT_NETWORK, type NetworkId, NETWORKS, onNetwork } from "../lib/network";

/** The network the page suites run on: the one this checkout has an index for (default Tiramisu). */
export const E2E_NETWORK = (process.env.E2E_NETWORK ?? "tiramisu") as NetworkId;
/** E2E_NETWORK's definition: its name, flags (`genesisSeeded`, `dataExplorerUrl`) and whether it is the default. */
export const NETWORK = { ...NETWORKS[E2E_NETWORK], isDefault: E2E_NETWORK === DEFAULT_NETWORK };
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

/** Projects on the Decode map, from its "N projects · M datasets · drag to turn" line. */
export const mapProjects = async (page: Page) => Number((await page.getByText(/ projects? · .* datasets? · drag to turn/).filter({ visible: true }).first().innerText()).split(" ")[0]!.replace(/\D/g, ""));
/** Too few to show one part of the map apart from the rest (followups T04): one project. */
export const ONE_PROJECT = "one project on this network's map";

import { expect, type Locator, test } from "@playwright/test";
import { isReadableLabel } from "@arkiv-agent/catalogue/infer-name";
import { middle } from "../lib/format";
import { mapProjectKey } from "../lib/map-search";
import { E2E_NETWORK, open } from "./open";

// Playwright cannot locate text drawn into WebGL. Trace one label with a unique ink colour in the
// test browser, then find its rendered pixels and use real mouse events on the map canvas.
function markOneLabel(inferred: boolean) {
  const original = CanvasRenderingContext2D.prototype.fillText;
  let label: string | undefined;
  CanvasRenderingContext2D.prototype.fillText = function (...args) {
    const [text] = args;
    const isLabel = this.canvas.height === 56 && this.textBaseline === "middle" && this.font.includes("40px Inter");
    if (!label && isLabel && text.startsWith("≈ ") === inferred) {
      label = text;
      document.documentElement.dataset.testMapLabel = text;
    }
    if (!isLabel || text !== label) return original.apply(this, args);
    const saved = this.fillStyle;
    this.fillStyle = "#ff00ff";
    try { original.apply(this, args); } finally { this.fillStyle = saved; }
  };
}

async function labelPoints(canvas: Locator) {
  const png = await canvas.screenshot({ scale: "css" });
  return canvas.evaluate(async (_, source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const offscreen = new OffscreenCanvas(image.width, image.height);
    const ctx = offscreen.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    const points = new Map<string, { x: number; y: number }>();
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const at = (y * image.width + x) * 4;
        const [r, g, b] = [pixels[at]!, pixels[at + 1]!, pixels[at + 2]!];
        if (r < 115 || b < 115 || g > Math.min(r, b) / 4 || Math.abs(r - b) > 40) continue;
        const cell = `${Math.floor(x / 4)}:${Math.floor(y / 4)}`;
        if (!points.has(cell)) points.set(cell, { x, y });
      }
    }
    return [...points.values()];
  }, png.toString("base64"));
}

// The layout keeps moving for up to 9 s, then the camera reframes the map for 1.6 s. A label read
// before then has moved by the time it is hovered or clicked. Wait until three reads in a row match.
async function waitForStillLabel(canvas: Locator) {
  let last = "";
  let same = 0;
  await expect.poll(async () => {
    const now = JSON.stringify(await labelPoints(canvas));
    same = now !== "[]" && now === last ? same + 1 : 0;
    last = now;
    return same;
  }, { timeout: 25_000, intervals: [300] }).toBeGreaterThanOrEqual(2);
}

test("a visible map label shows the project tooltip and opens the same project pane", async ({ page, context, baseURL }) => {
  test.setTimeout(60_000);
  // Run on both network fixtures. Rabdi has displayable inferred labels; the Tiramisu fixture uses named labels.
  const inferred = E2E_NETWORK === "rabdi";
  const theme = inferred ? "light" : "dark";
  await page.setViewportSize({ width: 1440, height: 900 });
  await context.addCookies([{ name: "theme", value: theme, url: baseURL! }]);
  await page.addInitScript(markOneLabel, inferred);
  await open(page, "/decode");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", theme);
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  if (inferred) await page.getByRole("button", { name: "Pane at bottom", exact: true }).click();
  const map = page.getByRole("region", { name: "Map" });
  const canvas = map.getByRole("img", { name: /3D map/ }).locator("canvas");
  const tooltip = map.locator(".float-tooltip-kap");
  await expect(canvas).toBeVisible({ timeout: 25_000 });
  await expect(html).toHaveAttribute("data-test-map-label", /.+/);
  const label = (await html.getAttribute("data-test-map-label"))!.replace(/…$/, "");
  await waitForStillLabel(canvas);
  const box = (await canvas.boundingBox())!;

  let chosen = "";
  let projectId = "";
  await expect.poll(async () => {
    for (const point of (await labelPoints(canvas)).slice(0, 12)) {
      const at = { x: box.x + point.x + 0.5, y: box.y + point.y + 0.5 };
      await page.mouse.move(at.x, at.y);
      const target = await tooltip.evaluate((el) => ({
        title: el.firstElementChild?.firstChild?.textContent?.trim(),
        id: el.firstElementChild?.getAttribute("data-project-id"),
      }));
      if (!target.id || !target.title?.startsWith(label) || !(await tooltip.innerText()).includes("the whole project")) continue;
      await expect(canvas).toHaveCSS("cursor", "pointer");
      const key = mapProjectKey(target.id)!;
      if (!isReadableLabel(key)) await expect(tooltip).toContainText(`Key ${key}`);
      await page.mouse.click(at.x, at.y);
      chosen = target.title.replace(/^≈ /, "").replace(/ \(inferred\)$/, "");
      projectId = target.id;
      return chosen;
    }
    return "";
  }, { timeout: 30_000 }).not.toBe("");
  await expect(map.getByRole("button", { name: "Back to the full map" })).toBeVisible();
  const key = mapProjectKey(projectId)!;
  const heading = map.getByRole("heading", { level: 2 }).last();
  const inferredHeading = heading.getByText(chosen, { exact: true });
  // Strong names appear in the pane too. The map can also use a weak guess, while the pane keeps
  // its existing UUID or wallet text for that same project.
  if (inferred && await inferredHeading.count()) await expect(inferredHeading).toBeVisible();
  else await expect(heading).toHaveText(projectId.startsWith("label:") ? key : middle(key));

  const search = map.getByRole("combobox", { name: "Find a project or dataset on the map" });
  await search.fill(key);
  const projects = map.getByRole("listbox").getByRole("group", { name: /^Projects/ });
  await expect(projects.getByRole("option").filter({ hasText: chosen }).first()).toBeVisible();
});

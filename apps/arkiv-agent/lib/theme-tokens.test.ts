/* Light theme tokens against design/09 (section 2 tables, acceptance checks 10-13). The light block is
   parsed from globals.css; contrast is WCAG 2.1, tints are the 12% fill over white (01). */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARCHETYPE_COLOR } from "../components/decode/palette";

const app = join(import.meta.dirname, "..");
const css = readFileSync(join(app, "app/globals.css"), "utf8");

const vars = (block: string) =>
  Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
const dark = vars(css.slice(css.indexOf("@theme {"), css.indexOf("}", css.indexOf("@theme {"))));
const lightStart = css.indexOf("@variant light {");
const light = vars(css.slice(lightStart, css.indexOf("}", lightStart)));

// design/09 section 2: the light value of every token.
const SPEC: Record<string, string> = {
  canvas: "#f6f4ef", surface: "#ffffff", raised: "#f3f4f6", overlay: "#ffffff",
  "border-subtle": "#e9e6de", "border-default": "#d1d5db", "border-control": "#6b7280",
  "text-primary": "#111111", "text-secondary": "#374151", "text-tertiary": "#5f6672", "text-disabled": "#9ca3af",
  accent: "#b3461a", "accent-fill": "#fe7446", "accent-fill-hover": "#e5673f", "on-accent": "#111111",
  ai: "#181ea9", live: "#1b7a4c", warn: "#8f5b00", danger: "#b42318", info: "#374151", focus: "#b3461a",
  "series-1": "#e5673f", "series-2": "#181ea9", "series-3": "#b97500", "series-4": "#1b7a4c", "series-5": "#c2185b", "series-6": "#1863dc",
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };
const tint = (hex: string) => `#${rgb(hex).map((c) => Math.round(c * 0.12 + 255 * 0.88).toString(16).padStart(2, "0")).join("")}`;
const hue = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

describe("light tokens (check 10)", () => {
  it("give every colour token a light value equal to the spec", () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
    expect(light).toEqual(SPEC);
  });
  it("keep dark as the default @theme values (01 unchanged)", () => {
    expect(dark).toMatchObject({ canvas: "#07090f", surface: "#0d111a", accent: "#3ddcc5", "accent-fill": "#3ddcc5", "series-1": "#3ddcc5", "series-5": "#f28fcb" });
  });
  it("apply under data-theme=light, and under system only when the OS prefers light", () => {
    expect(css).toMatch(/&:where\(\[data-theme="light"\], \[data-theme="light"\] \*\) \{ @slot; \}/);
    expect(css).toMatch(/@media \(prefers-color-scheme: light\) \{ &:where\(\[data-theme="system"\], \[data-theme="system"\] \*\) \{ @slot; \} \}/);
  });
});

describe("light contrast (checks 11-13)", () => {
  const [white, sand] = [light.surface!, light.canvas!];
  it("text tokens pass AA on white and sand; tertiary on sand at least 5.2", () => {
    for (const t of ["text-primary", "text-secondary", "text-tertiary", "accent", "ai", "live", "warn", "danger", "info"])
      for (const bg of [white, sand]) expect(ratio(light[t]!, bg), `${t} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light["text-tertiary"]!, sand)).toBeGreaterThanOrEqual(5.2);
  });
  it("button text on orange is at least 7, focus ring and control border at least 3", () => {
    expect(ratio(light["on-accent"]!, light["accent-fill"]!)).toBeGreaterThanOrEqual(7);
    // Not accent-fill: #FE7446 is 2.69 on white (09's table says 3.31, which is the hover #E5673F). The
    // ink label (7.0) identifies the button, so the fill itself needs no 3:1 (WCAG 1.4.11).
    for (const t of ["focus", "border-control"]) expect(ratio(light[t]!, white), t).toBeGreaterThanOrEqual(3);
    expect(ratio(light.focus!, sand)).toBeGreaterThanOrEqual(3);
  });
  it("chips: each meaning colour is at least 4.5 on its own 12% tint", () => {
    for (const t of ["live", "warn", "danger", "ai", "info", "accent"]) expect(ratio(light[t]!, tint(light[t]!)), t).toBeGreaterThanOrEqual(4.5);
  });
  it("chart series are at least 3 on white and no two neighbours are both blue", () => {
    const series = [1, 2, 3, 4, 5, 6].map((n) => light[`series-${n}`]!);
    for (const s of series) expect(ratio(s, white), s).toBeGreaterThanOrEqual(3);
    const isBlue = (h: string) => hue(h) >= 190 && hue(h) <= 260;
    series.slice(1).forEach((s, i) => expect(isBlue(s) && isBlue(series[i]!), `${series[i]} then ${s}`).toBe(false));
  });
});

describe("purpose colours on the decode scene (black, always dark)", () => {
  const chromatic = Object.entries(ARCHETYPE_COLOR).filter(([id]) => !["files", "test", "unclear"].includes(id));
  it("every purpose colour is at least 4.5 on the scene background", () => {
    for (const [id, c] of Object.entries(ARCHETYPE_COLOR)) if (id !== "unclear") expect(ratio(c, "#000000"), id).toBeGreaterThanOrEqual(4.5);
  });
  it("betting's hue is at least 30 degrees from every other chromatic purpose colour", () => {
    const own = hue(ARCHETYPE_COLOR.betting);
    for (const [id, c] of chromatic) if (id !== "betting") {
      const d = Math.abs(hue(c) - own);
      expect(Math.min(d, 360 - d), id).toBeGreaterThanOrEqual(30);
    }
  });
});

describe("no hard-coded dark colours outside the decode 3D panel (check 10)", () => {
  const SCENE = new Set(["palette.ts", "graph-scene.ts", "graph-3d.tsx", "records-cloud.ts"]);
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !/\.test\./.test(f) && !SCENE.has(f) ? [p] : [];
  });
  it("leaves only dark shadows that a light: class replaces", () => {
    const offenders = files(join(app, "components")).concat(files(join(app, "app"))).flatMap((p) =>
      readFileSync(p, "utf8").split("\n").flatMap((line, i) =>
        /#[0-9a-f]{3,8}\b|rgba?\(/i.test(line) && !/light:shadow-(soft|none)/.test(line) ? [`${p.slice(app.length)}:${i + 1}`] : []));
    expect(offenders).toEqual([]);
  });
});

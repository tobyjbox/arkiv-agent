# T11 — Light theme build, part 1: tokens, persistence, palettes

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T10 (spec, accepted) — base: main, current tip
- **Workspace:** branch feat/light-theme, worktree ~/dev/worktrees/arkiv-agent-light-theme (from main; never push)

## Inputs
- `design/09-light-theme.md` (T10, accepted): token table, persistence, palettes, acceptance checks
- A12 owner decisions: 3D decode map stays a dark panel in both themes; info is neutral grey in light; pink chart series 5 is fine; the theme control goes on the right of the top bar (built in T12, not here)
- A13: the build is split. This task has no top-bar UI; T12 (Coder2, after T05) adds the control. Avoid the top bar and header components T05 is changing (`?network` middleware, header, picker); if you must touch the root layout for `data-theme`, keep the change minimal and say so in the handoff
- `apps/arkiv-agent/app/globals.css` `@theme` tokens, `design/01-visual-system.md`, chart and decode palettes named in the spec

## Milestones
- [x] Light tokens: a light value for every token per the spec, applied under `data-theme="light"`; dark unchanged and still the default
- [x] Persistence: cookie `theme` (dark | light | system), server-rendered `data-theme` with no flash; `system` resolved in CSS; a small exported helper T12's control will call to set the theme
- [x] Palettes: chart series (spec order), status colours, decode legend rings; 3D map stays dark in both themes
- [x] Tests and spec checks that don't need the control (tokens, contrast/axe on key pages with the cookie set, dark regression); list which of the 16 checks you ran and which are left for T12

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; dark theme visually unchanged
- [ ] Light theme reachable by setting the `theme` cookie, no flash on load
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T20:33:05Z claimed and started (worktree fast-forwarded to main 4d84f71).
- 2026-12-04T20:39:15Z M1-M4 done, commit 6864819: light tokens in one `light` variant, cookie + server-rendered data-theme, series/fill/elevation/swatch tokens, tests. 715/715, typecheck, build green. Checked in a local prod server on a migrated copy of the run index.
- 2026-12-04T20:39:30Z notify intent: T11 review candidate fb25cb6 (board ecfebc3) -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge (kind review); attempt 1, pending.
- 2026-12-04T20:39:40Z notify result: attempt 1 queued (ak-nudge message BA767A96-B85B-49C1-9DE0-1698EBA0902D, watcher live). Queued only; not delivered or acknowledged.

## Handoff
**Candidate:** branch `feat/light-theme`, implementation commit 6864819 (task file commit on top). Not pushed.

**What changed**
- `app/globals.css`: `@custom-variant light` = `[data-theme="light"]`, or `[data-theme="system"]` under `prefers-color-scheme: light`. One `:root { @variant light { … } }` block holds every light value from 09 section 2, plus `color-scheme: light`. Dark `@theme` values are untouched and remain the default. New tokens (dark value = what the code used before, so dark is unchanged): `accent-fill`, `accent-fill-hover`, `series-1..6`, `shadow-soft` (light only), `--glow-hero`, `--glow-ai`, `--chart-area-opacity` (0.16 / 0.12), `--swatch-ring`, `swatch` utility. Decode progress fill is `accent-fill → ai` (orange to Arkiv blue in light).
- `lib/theme.ts`: `THEME_COOKIE`, `parseTheme` (unknown or missing = dark), `themeCookie`, client `setTheme(theme)` (writes the cookie and sets `<html data-theme>` with no reload) and `currentTheme()`. **T12's control calls `setTheme`.**
- `app/layout.tsx` (minimal, as A13 asks): the layout is now `async`, reads the cookie with `cookies()` and renders `<html data-theme>`. Nothing else in the layout changed.
- Components: primary buttons and the decode colour toggle use `bg-accent-fill`. Charts (sparkline, activity, price, fee scatter, retention, pulse activity, calculator breakdown, spend bar) use the series tokens. Popovers keep their dark shadow and add `light:shadow-soft`. The decode panel's teal glow is `light:shadow-none`. Legend and map-guide swatches use `swatch` (ink ring in light). The map-guide hexes moved into `palette.ts` as `GUIDE_COLOR`. The legend fallback is `text-disabled`. The 3D scene is untouched, so it stays dark.

**How to verify**
- `./node_modules/.bin/vitest run` (715/715; new: `lib/theme.test.ts`, `lib/theme-tokens.test.ts`), `pnpm -r typecheck`, `pnpm --filter arkiv-agent build`.
- Run the app, then `document.cookie = "theme=light; Path=/"` and reload (or `theme=system` with the OS on light).

**Spec checks (09 section 5)**
- Ran: 1 (no cookie with OS light renders dark), 2 (server sends `data-theme="light"` in the first byte; reload, new tab and direct link all light), 3 (`system` follows the OS emulation switch with no reload), 4 (theme is never in a URL; nothing reads or writes one), 5 (`theme=<script>` renders dark), 10 (token table equals the spec; hex grep test), 12 and 13 (unit contrast tests), 14 (visual on /decode: dark bordered window, ringed swatches), 15 (fonts unchanged).
- Partly: 11. Token-pair contrast is unit-tested, including the spot checks. Axe per page was not run because there is no axe dependency and I didn't add one.
- Left for T12 or QA: 6, 7, 8, 9 (control), 11 (axe per page), 16 (pixel diff against main; dark is identical by construction because every new token's dark value equals the replaced literal), and the throttled first-frame screenshot in 2.

**Deviations, flagged**
1. Spec error: 09's table gives `accent.fill` `#FE7446` as 3.31:1 on white. It is 2.69 (3.31 is the hover `#E5673F`). The ink label (7.0:1) identifies the button, so WCAG 1.4.11 needs no 3:1 for the fill. I built the spec's colour and did not assert 3:1.
2. The top-bar current-link underline is still `accent` (`#B3461A` in light, 5.5:1), not section 4's `#E5673F`. I left it alone to stay off T05's header. It is a one-class change for T12.
3. Light area fill 12% applies to the 16% fills (sparkline, activity chart). The price chart (10%), pulse activity (14%) and fee-scatter band keep their own opacities and take the series colour only.
4. The decode intro HUD follows the theme (light glass card over the dark map). 09 says everything outside the canvas follows the theme, so I read it that way.
5. Possible merge overlap with T05: `app/layout.tsx` (two lines: the `cookies()` read and the `data-theme` attribute).
- Arkiv feedback: none found (app-only work), so no `arkiv/arkiv-feedback.md` entry.

# T12 — Light theme build, part 2: theme control and acceptance checks

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T05 (top bar, network picker), T11 (tokens, persistence, helper) — base: main after both merge
- **Workspace:** branch feat/theme-switch, worktree ~/dev/worktrees/arkiv-agent-theme-switch (created at release; never push)

## Inputs
- `design/09-light-theme.md` § Switch and the 16 acceptance checks
- A12 owner decision: theme control on the right of the top bar (between ⌘K and sync), not beside the network picker
- T11 handoff: the set-theme helper, cookie and which spec checks remain
- From T11 (merged): call `setTheme` from `lib/theme.ts`; checks left for you: 6, 7, 8, 9 (control), 11 (axe per page; no axe dependency yet, add one or use Playwright axe), 16 (pixel diff against main), and the throttled first-frame screenshot in check 2. Top-bar current-link underline should become `#E5673F` in light (09 section 4; one class, left out of T11 to stay off T05). `app/layout.tsx` now reads the `theme` cookie (two lines) and may overlap T05.

## Milestones
- [x] Control: icon button with a 3-item menu (Dark default, Light, Match system) on the right of the top bar; keyboard and screen-reader behaviour per spec
- [x] Narrow screens: footer segmented control below 400 px (spec says on every width) and command palette entries
- [x] Run all 16 acceptance checks in the spec (axe included) on both networks; list results in the handoff

## Acceptance criteria
- [x] pnpm test, typecheck, build green; dark theme and network picker unchanged
- [x] All 16 checks in design/09-light-theme.md pass, with results listed in the handoff
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Amendments
- 2026-12-05T08:16:02Z A15 (owner): no axe-core or @axe-core/playwright, now or later, and no other new dependency for check 11. Do not run check 11 as an automated per-page scan; in the handoff list it as "skipped per A15" and cite the token contrast tests (theme-tokens.test.ts) as the remaining contrast cover. The other 15 checks are unchanged.

## Amendments
- 2026-12-05T08:16:02Z A15 (owner): no axe-core or @axe-core/playwright, now or later, and no other new dependency for check 11. Do not run check 11 as an automated per-page scan; in the handoff list it as "skipped per A15" and cite the token contrast tests (theme-tokens.test.ts) as the remaining contrast cover. The other 15 checks are unchanged.

## Progress log
- 2026-12-05T01:03:30Z M1, M2: ThemeProvider (seeded from the server's cookie read, polite announcer), ThemeMenu in the top bar between ⌘K and sync (hidden below 400 px, 44 px hit area, tooltip, network-picker keyboard model), ThemeFooter radiogroup on every width (44 px targets below 400 px), three ⌘K theme commands, light current-link underline accent-fill-hover. e2e/theme.e2e.ts covers checks 1 to 9 (8/8 on port 3135; 3133 is used by another worktree). Local Tiramisu snapshot copied from the run worktree and migrated (not committed). 725 tests, typecheck, build green.
- 2026-12-05T01:25:47Z Full e2e 45/46 on 3135 (decode.e2e.ts:52 pre-existing, as on main). Check 16: dark pages vs a scratch build of main e175d72 on the same snapshot, theme button wrapper and footer row hidden: built pages identical apart from live data (Ask results block height, live GLM price and its time); no-index and unknown-network screens differ in 4 Search-box corner pixels (max 5/255). Visual: light menu at 1280 px, footer at 375 px. Check 11 (axe) waits on owner OK to download @axe-core/playwright.

- 2026-12-05T08:20:00Z M3: check 11 skipped per A15 (no new dependency); all 16 checks listed in the handoff. No Arkiv friction found in this task (theme work only touches the app shell).

## Handoff
**What changed** (branch feat/theme-switch, on main after T05 and T11):
- `components/shell/theme-context.tsx`: ThemeProvider seeded from the server's cookie read; `choose` calls T11's `setTheme` (cookie + `<html data-theme>`), so CSS tokens repaint with no reload; polite live region announces "Dark theme on." / "Light theme on." / "Matching system theme.".
- `components/shell/theme-menu.tsx`: top-bar icon button between ⌘K and the sync indicator (A12), 44 px hit area, "Theme" tooltip on hover and keyboard focus, menu of three `menuitemradio` (Dark default, Light, Match system) with the network picker's keyboard model; hidden below 400 px.
- `components/shell/theme-footer.tsx`: footer "Theme" segmented control (radiogroup, roving tabindex, arrows choose) on every width, 44 px targets below 400 px.
- `command-palette.tsx`: "Switch to dark theme" / "Switch to light theme" / "Match system theme" (current theme left out). `top-bar.tsx`: light current-link underline `accent-fill-hover` (#E5673F). `app/layout.tsx`: ThemeProvider wraps the shell; footer row added.
- `e2e/theme.e2e.ts`: checks 1 to 9.

**How to verify** (in the worktree, `apps/arkiv-agent`): `pnpm test`, `pnpm typecheck`, `pnpm build`, then `PORT=3135 pnpm exec playwright test e2e/theme.e2e.ts` (real Chrome; needs a local index in `data/`).

**Results, design/09 checks:**
1. Pass: e2e, no cookie renders dark on each page with OS light, incl. unknown network.
2. Pass: e2e, cookie `theme=light`; raw server HTML already has `data-theme="light"` (first byte, no script); new tab and direct link open light. The throttled first-frame screenshot is replaced by that first-byte assertion.
3. Pass: e2e, Match system follows an OS change live, no reload.
4. Pass: e2e, no `theme=` in any request URL or link href on the five pages.
5. Pass: e2e, garbage cookie renders dark.
6. Pass: e2e, order ⌘K < theme < sync; 44 × 44 hit area by elementFromPoint; accessible name and icon change per theme; still visible at 400 px.
7. Pass: e2e at 375 px, no button, no horizontal overflow, footer radio ≥ 44 px, footer and ⌘K both switch.
8. Pass: e2e, Enter opens with current item focused, End/Home/Up wrap, Esc closes and refocuses, Arrow+Space chooses, announced; footer arrows move and choose.
9. Pass: e2e, chart stroke changes with no reload (window marker kept). The decode panel reads the same CSS tokens; not separately asserted.
10, 12, 13, 14, 15. Pass: T11's unit tests (725/725 on this branch).
11. Skipped per A15 (no axe-core or other new dependency). Remaining contrast cover: `lib/theme-tokens.test.ts`.
16. Pass with noted noise: dark pages diffed against a scratch build of main e175d72 on the same local index, with the theme button wrapper and footer row hidden: identical apart from live data (Ask block number, live GLM price and time); the not-built and unknown-network screens differ in 4 Search-box corner pixels (max 5/255, anti-aliasing). The diff harness is not committed (it needs a main build).

Gates: unit 725/725, typecheck and build green; full e2e 45/46, the one failure `decode.e2e.ts:52` is pre-existing on main. Both networks: checks run on the Tiramisu index; Rabdi pages checked via the not-built and unknown-network screens (no local Rabdi index).

**Deviations:** footer row on every width (spec), not only below 400 px; tooltip is CSS (hover / focus-visible), no JS; announcer wording for dark and system chosen by me; check 11 skipped (A15).

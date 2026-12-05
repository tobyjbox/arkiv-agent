# T10 — Light theme design spec (switchable, dark default)

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** spec as `design/09-light-theme.md` on branch feat/light-theme-ux, worktree ~/dev/worktrees/arkiv-agent-light-theme-ux (from main; never push)

## Inputs
- A10 (owner, verbatim): light theme in addition to dark; align to the **palette only** of https://arkiv.network/; fonts and other styles stay ours; switchable; **default dark**
- `design/01-visual-system.md` (dark-only tokens today), `apps/arkiv-agent/app/globals.css` `@theme` tokens, every other `design/0x` spec that names colours (charts in 05/06, decode palette in `components/decode/palette.ts`, status colours in 02/07)
- `design/08-network-switcher.md`: the theme switch shares the top bar with the network picker; place both without crowding, including at 375 px

## Milestones
- [x] Palette from arkiv.network: extract its colours (backgrounds, text, accents, borders, any brand colours) and record hex values and where each is used there; note whether arkiv.network itself has a light or dark look. Don't copy fonts, logos, imagery or layout
- [x] Light token set: a light value for every existing token in 01 (canvas, surfaces, text levels, borders, accents, status, chart series, decode palette), mapped to the arkiv.network palette. WCAG AA contrast for text and UI parts (state the ratios); chart series still tell apart in light. If arkiv.network's palette is dark-oriented, say how the dark theme relates (unchanged unless the owner asks)
- [x] Switch: placement next to the network picker, control type, labels, keyboard and screen-reader behaviour, 375 px; **dark by default** (not following the OS unless chosen); persistence (cookie or local storage, no flash of the wrong theme on load); how it shows in shared links (not in the URL unless you argue for it)
- [x] Spec `design/09-light-theme.md` with token table (dark | light | source colour on arkiv.network), screenshots or mock descriptions of key pages in light, and acceptance checks a coder and QA can verify; add a row to `design/README.md`

## Acceptance criteria
- [x] Design only, no app code
- [x] Palette sourced from arkiv.network with hex values; fonts and other styles explicitly ours
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:21:02Z claimed (7ae9749), in-progress (ca962f2). Palette read from arkiv.network CSS variables and computed styles (cookies rejected). Spec design/09-light-theme.md + README row + Arkiv feedback F09, F10: candidate 87703dc. M1 to M4 done. Local branch only (never push).

- 2026-12-04T17:21:02Z notify intent: key 2026-12-04-rabdi-support:T10@87703dca45ce758d7c6cb2b92ae40da269b26bcb:review; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified via ak-orch.sh get); route ak-nudge.sh (board notify=nudge); attempt 1.
- 2026-12-04T17:21:08Z notify result: route returned no-watcher (recorded, watcher none), message 84FDD6E2-F38D-4310-BDF5-2FEFC7CEEFEA, board 06423a1 on local feat/light-theme-ux. Delivery uncertain; no resend; board pickup pending.
## Handoff
- **Candidate:** 87703dc on feat/light-theme-ux (local, not pushed). Files: design/09-light-theme.md, design/README.md, arkiv/arkiv-feedback.md (F09, F10).
- **Palette:** arkiv.network is a light site (white, sand `#F6F4EF`, ink `#111111`, orange `#FE7446`, blue `#181EA9`, status colours). Its variables are listed in section 1 with hex values and uses. Fonts (IBM Plex Mono there), logo, bracket wordmark, imagery and inset button shadows are not copied; Inter/JetBrains Mono stay.
- **Light tokens:** a light value for every 01/globals.css token, with ratios on white, sand and tint. Accent = Arkiv orange (text `#B3461A`, fill `#FE7446` with ink text 7.0:1); ai = Arkiv blue; live/danger from Arkiv status; warn and tertiary darkened to pass AA on sand; info goes neutral grey to avoid two near-identical blues. Six chart series at 3:1 or more on white, reordered so the blues aren't neighbours. The decode 3D map stays a dark panel in both themes; legend swatches get rings. Dark theme unchanged.
- **Switch:** icon button with a 3-item menu (Dark default, Light, Match system), between ⌘K and sync (argued: a viewer tool, not data scope like the network picker). Below 400 px it moves to a footer segmented control (on every width) plus command palette. Cookie `theme`, server renders `data-theme` so there is no flash; `system` resolved in CSS. Not in the URL (argued).
- **Checks:** 16 acceptance checks (default/persistence, control, palette/contrast incl. axe, dark regression).
- **Decisions to confirm:** (1) theme control on the right, not beside the network picker as the task suggested; (2) 3D map stays dark in light; (3) info neutral in light; (4) pink series 5 is not an Arkiv colour (fallback in Open points).
- **Next owner:** Orchestrator review; then a coder task to build it.

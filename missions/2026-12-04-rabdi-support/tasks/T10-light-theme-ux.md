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
- [ ] Palette from arkiv.network: extract its colours (backgrounds, text, accents, borders, any brand colours) and record hex values and where each is used there; note whether arkiv.network itself has a light or dark look. Don't copy fonts, logos, imagery or layout
- [ ] Light token set: a light value for every existing token in 01 (canvas, surfaces, text levels, borders, accents, status, chart series, decode palette), mapped to the arkiv.network palette. WCAG AA contrast for text and UI parts (state the ratios); chart series still tell apart in light. If arkiv.network's palette is dark-oriented, say how the dark theme relates (unchanged unless the owner asks)
- [ ] Switch: placement next to the network picker, control type, labels, keyboard and screen-reader behaviour, 375 px; **dark by default** (not following the OS unless chosen); persistence (cookie or local storage, no flash of the wrong theme on load); how it shows in shared links (not in the URL unless you argue for it)
- [ ] Spec `design/09-light-theme.md` with token table (dark | light | source colour on arkiv.network), screenshots or mock descriptions of key pages in light, and acceptance checks a coder and QA can verify; add a row to `design/README.md`

## Acceptance criteria
- [ ] Design only, no app code
- [ ] Palette sourced from arkiv.network with hex values; fonts and other styles explicitly ours
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

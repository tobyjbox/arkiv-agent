# T18 — Project picker: group by domain toggle

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T16 (same Decode page; base: main after T16 merges)
- **Workspace:** branch feat/group-by-domain, worktree ~/dev/worktrees/arkiv-agent-group-by-domain (created at release; never push)

## Inputs
- A20 (owner, verbatim): "on this view, I need to have a toggle to group by Project domain (the second column)."
- The view: Arkiv-Decode "Pick a project" panel, `apps/arkiv-agent/components/decode/project-panel.tsx`. Today it lists the 14 largest decoded projects (`purpose.archetype !== "unclear"`) with a colour dot and the domain label (`ARCHETYPE_LABEL`, `ARCHETYPE_COLOR`, `@arkiv-agent/decode/purpose`)
- Reuse existing toggle patterns (segmented control styles already in the app, e.g. Insights period toggle or the catalogue filters); design/01, design/02; both themes (design/09)

## Milestones
- [x] Toggle "List / By domain" on the panel (keyboard and screen-reader friendly; choice remembered per viewer, e.g. localStorage with try/catch, or URL param)
- [x] By domain: one heading per domain (colour dot, label, project count), projects under it by size; domains ordered by size; long groups show the top few with "Show all N"; clicking a project selects it on the map exactly as the list does
- [x] Unit tests for grouping; e2e that toggles and selects a project; gate green; handoff

## Acceptance criteria
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Both networks and both themes; 375 px without overflow; 44 px targets below 400 px
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:09:47Z M1 to M3 done (adadc4e). Vitest 753/753, typecheck, build green; full e2e 51/51 on port 3137. No Arkiv friction found.

## Handoff
**What changed** (branch feat/group-by-domain, from main 67c67e8 with T16):
- `lib/project-groups.ts` (+ test, 5 cases): `groupByDomain` groups decoded projects by `purpose.archetype` and leaves out "unclear", as the list does. Projects are ordered by live records; domains by total live records, then project count, then A to Z. `readPickerMode` reads the stored choice: anything but "domain", or a storage error, gives the list.
- `components/decode/project-panel.tsx`: a "List / By domain" segmented toggle beside "Pick a project". It uses the map's "Colour by" style, a `role=group` labelled "Show projects as" with `aria-pressed` buttons. The choice is remembered in localStorage (`arkiv-agent:decode-picker`, try/catch). The server and first paint show the list, so hydration matches.
  - By domain: one `section` per domain, with a heading showing the colour dot, label and project count. Projects are listed by size with their live count. Each group shows the top 4, then "Show all N" / "Show fewer" (`aria-expanded`). A click selects the project through the same `onSelect` as the list.
  - List: unchanged (top 14 with domain label). Below 400 px, rows, toggle and Show all are 44 px tall.

**How to verify** (`apps/arkiv-agent`, a local Tiramisu index with decode built): `pnpm test`, `pnpm typecheck`, `pnpm build`, `PORT=3137 pnpm exec playwright test e2e/project-picker.e2e.ts`. By hand: /decode?network=tiramisu, then By domain.

**Results:** vitest 753/753; typecheck and build green; full e2e 51/51, with 2 new tests (toggle, grouping order, Show all, remembered after reload, click selects; 375 px 44 px targets and no overflow in both views). The new e2e passed 10/10 in repeats. Checked in the browser: dark at 1280 px (10 domains on Tiramisu), light at 375 px. No new dependencies.

**Limits:** the local Rabdi index has no decode built, so on Rabdi only the not-built screen was seen. Nothing in the code depends on the network.

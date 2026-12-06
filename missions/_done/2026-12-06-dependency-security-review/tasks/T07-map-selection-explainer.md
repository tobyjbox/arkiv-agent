# T07 — Decode map: "What am I looking at?" explainer for the selected-project view (A41)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/map-selection-explainer, worktree ~/dev/worktrees/arkiv-agent-map-selection-explainer (never push)

## Inputs
- Owner (A41): add an explainer link to the view where a project is selected on the Decode map, with text similar to this (orchestrator's answer, which the owner pasted back):
  - The big ringed planet is the project, here "≈ Battle Arena". The `≈` means the name is inferred.
  - The small glowing pink planets are its datasets. The soft glow around them is their halo, which is just styling.
  - The thin grey-blue lines from the project to each dataset mean "this dataset belongs to this project". They don't move.
  - The thick teal line with moving dots is a record link. Records in one dataset hold the key of a record in another, so one dataset's data points at another's. The dots travel in the direction of the link. More links mean a thicker line and more dots, up to 5. If more than half of the links are broken (the target record has expired or is missing), the line turns red.
  - Why the dots only show here: on a big map like Rabdi, only the selected project's record links carry moving dots, to keep the frame rate up. That's why they appear once you've picked a project.
- Existing: `components/decode/map-guide.tsx` (Guide dialog, legend marks Dot/Line, GUIDE_COLOR, LINK_KINDS, BROKEN_COLOR), `components/decode/decode-view.tsx:165`, particle rule `graph-3d.tsx:153-162` (PARTICLES_ALL_MAX), member colour `palette.ts` MEMBER_COLOR.

## Milestones
- [x] A small link, "What am I looking at?", shown on the map while a project is selected (near the selection, not covering it; keyboard reachable). It opens a short explainer (dialog or popover, the same style as the Guide) with the points above, using the selected project's display name (with ≈ when inferred) and the same colour swatches as the Guide. Datasets are coloured by purpose or flags, so say "small planets" instead of naming a fixed colour. The explainer ends with a link to the full Guide
- [x] Wording that matches the map's real behaviour: the dots-only-when-selected sentence appears only when the map is over PARTICLES_ALL_MAX (on a small map every record link has dots), and the red rule is "more than half broken"
- [x] Full Guide gains the missing facts: ≈ means the name is inferred; on a large map only the selected project's links carry lights; up to 5 lights per line; the thin grey-blue line is membership (name its colour)
- [x] Unit test for the explainer text rules (large vs small map, inferred vs label name); browser check in both themes; gate green

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`

## Progress log
- 2026-12-06 claimed; explainer, Guide facts, unit and e2e tests, browser check in both themes, gate run.

## Handoff
**What changed**
- New `components/decode/selection-explainer.tsx`: "What am I looking at?" (keyboard reachable button) appears under "Back to the full map" while a project is selected.
  - It sits stacked, not beside it: side by side, it covered the "Colour by" controls on a narrower map.
  - It opens a dialog in the Guide's style with the Guide's swatches and ends with "Open the full Guide", which closes it and opens the Guide (the Guide dialog now has id `decode-map-guide`).
- Wording rules live in `lib/map-explainer.ts` (`explainerPoints`, pure):
  - The project is named exactly as the map draws it: the hub node's label, with `≈` and one sentence on what it means only when inferred.
  - Datasets are "small glowing planets" coloured by purpose or flags, with no fixed colour.
  - Membership is "thin grey-blue lines".
  - Lights go "up to 5" (`PARTICLES_MAX`), and a line turns red when "more than half" of its links are broken.
  - The "why the lights show only now" sentence appears only when the map's record links are at or above `PARTICLES_ALL_MAX`, the same `>=` graph-3d uses.
- `PARTICLES_ALL_MAX` and `PARTICLES_MAX` moved to `palette.ts`, and graph-3d imports them, so the explainer, the Guide and the renderer share one number.
- Full Guide:
  - The projects item now says a name starting with ≈ is inferred.
  - A new "Thin grey-blue lines" membership item has the `MEMBER_COLOR` swatch.
  - The lights item gains "up to 5 on one line" and "on a large map (200 record links or more) only the selected project's links carry lights".

**Tests**
- Unit: `lib/map-explainer.test.ts` covers an inferred vs a label name and a small (199) vs a large (200, 1,500) map, and states the 5-light and more-than-half rules with no fixed colour.
- e2e: `e2e/selection-explainer.e2e.ts`:
  - The link is absent until a project is selected.
  - It opens by keyboard and shows the right text.
  - "Open the full Guide" switches to the Guide, and the link goes away after "Back to the full map".

**Browser check (Rabdi, 712 record links)**
- Dark: "≈ Battle Arena" selected, and the large-map sentence shows.
- Light: "≈ Hooktax" selected; the dialog reads well and nothing overlaps.

**Gate**
- vitest 877/877, typecheck green, build green.
- e2e 66/68. The 2 failures are not in code this task touches:
  - `price-chart.e2e.ts:30` fails on this branch's base: Financials changed after T38 (c875af4, 63becfc), and it passes on the older T38 build. No file under financials or components/cost changed here.
  - `decode.e2e:52` (sync announcer) fails on the older T38 build too.
- No new dependencies. No Arkiv friction found.

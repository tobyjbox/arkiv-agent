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
- [ ] A small link, "What am I looking at?", shown on the map while a project is selected (near the selection, not covering it; keyboard reachable). It opens a short explainer (dialog or popover, the same style as the Guide) with the points above, using the selected project's display name (with ≈ when inferred) and the same colour swatches as the Guide. Datasets are coloured by purpose or flags, so say "small planets" instead of naming a fixed colour. The explainer ends with a link to the full Guide
- [ ] Wording that matches the map's real behaviour: the dots-only-when-selected sentence appears only when the map is over PARTICLES_ALL_MAX (on a small map every record link has dots), and the red rule is "more than half broken"
- [ ] Full Guide gains the missing facts: ≈ means the name is inferred; on a large map only the selected project's links carry lights; up to 5 lights per line; the thin grey-blue line is membership (name its colour)
- [ ] Unit test for the explainer text rules (large vs small map, inferred vs label name); browser check in both themes; gate green

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

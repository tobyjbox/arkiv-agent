# T12 — Decode map colour key: Hide all / Show all toggle (A44)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T01 (Coder's queue). T07 (Coder2) also edits decode-view.tsx: if T07 merges first, branch from that main
- **Workspace:** branch feat/legend-hide-all, worktree ~/dev/worktrees/arkiv-agent-legend-hide-all (from main when claimed; never push)

## Inputs
- Owner (A44): "add a hide all toggle to here", meaning the colour key at the bottom of the Decode map (components/decode/decode-view.tsx, the `ul` "Show or hide by colour", `off` set, `toggle`, existing "Show all" link shown only when something is off).

## Milestones
- [ ] One toggle at the start or end of the key: "Hide all" when any colour is shown, "Show all" when all are hidden (it replaces today's conditional "Show all"; when some but not all are hidden, offer "Show all" as today plus "Hide all"; keep it to the fewest controls that read clearly). Works for both Colour by purpose and Colour by privacy flags
- [ ] Hide all covers every project colour; the "Mostly broken links" line switch keeps its own state (say so in the button title)
- [ ] With everything hidden, clicking one colour shows only that colour (the reason for the feature); the map, search and selection behave as when colours are hidden one by one
- [ ] Keyboard and screen reader: a real button with aria-pressed or a clear label; same caption style as the key
- [ ] The full Guide's "colour key" entry mentions Hide all
- [ ] Unit or e2e check; gate green

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

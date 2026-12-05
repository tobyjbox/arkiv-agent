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
- [ ] Toggle "List / By domain" on the panel (keyboard and screen-reader friendly; choice remembered per viewer, e.g. localStorage with try/catch, or URL param)
- [ ] By domain: one heading per domain (colour dot, label, project count), projects under it by size; domains ordered by size; long groups show the top few with "Show all N"; clicking a project selects it on the map exactly as the list does
- [ ] Unit tests for grouping; e2e that toggles and selects a project; gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Both networks and both themes; 375 px without overflow; 44 px targets below 400 px
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

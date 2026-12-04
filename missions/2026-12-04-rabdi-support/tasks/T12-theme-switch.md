# T12 — Light theme build, part 2: theme control and acceptance checks

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T05 (top bar, network picker), T11 (tokens, persistence, helper) — base: main after both merge
- **Workspace:** branch feat/theme-switch, worktree ~/dev/worktrees/arkiv-agent-theme-switch (created at release; never push)

## Inputs
- `design/09-light-theme.md` § Switch and the 16 acceptance checks
- A12 owner decision: theme control on the right of the top bar (between ⌘K and sync), not beside the network picker
- T11 handoff: the set-theme helper, cookie and which spec checks remain

## Milestones
- [ ] Control: icon button with a 3-item menu (Dark default, Light, Match system) on the right of the top bar; keyboard and screen-reader behaviour per spec
- [ ] Narrow screens: footer segmented control below 400 px (spec says on every width) and command palette entries
- [ ] Run all 16 acceptance checks in the spec (axe included) on both networks; list results in the handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; dark theme and network picker unchanged
- [ ] All 16 checks in design/09-light-theme.md pass, with results listed in the handoff
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

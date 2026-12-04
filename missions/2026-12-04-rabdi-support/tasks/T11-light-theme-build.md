# T11 — Build light theme (switchable, dark default)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T05 (top bar, switcher), T10 (spec) — base: main after T05 merges
- **Workspace:** branch feat/light-theme, worktree ~/dev/worktrees/arkiv-agent-light-theme (created at release; never push)

## Inputs
- `design/09-light-theme.md` (T10, accepted): token table, switch, persistence, 16 acceptance checks
- A12 owner decisions: theme control on the right of the top bar (between ⌘K and sync), not beside the network picker; 3D decode map stays a dark panel in both themes; info is neutral grey in light; pink chart series 5 is fine
- `apps/arkiv-agent/app/globals.css` `@theme` tokens, `design/01-visual-system.md`, chart and decode palettes named in the spec

## Milestones
- [ ] Light tokens: light values for every token per the spec, behind `data-theme`; dark unchanged
- [ ] Persistence: cookie `theme` (dark | light | system), server-rendered `data-theme`, no flash; `system` resolved in CSS; dark default
- [ ] Switch: icon button + 3-item menu on the right of the top bar; footer segmented control below 400 px; command palette entries; keyboard and screen-reader behaviour per spec
- [ ] Charts, decode legend rings, status colours per spec; run the spec's 16 acceptance checks (axe included) and record results in the handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; dark theme visually unchanged (regression checks in the spec)
- [ ] All 16 checks in design/09-light-theme.md pass, with results listed in the handoff
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

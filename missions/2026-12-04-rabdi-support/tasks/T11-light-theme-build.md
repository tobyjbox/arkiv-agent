# T11 — Light theme build, part 1: tokens, persistence, palettes

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T10 (spec, accepted) — base: main, current tip
- **Workspace:** branch feat/light-theme, worktree ~/dev/worktrees/arkiv-agent-light-theme (from main; never push)

## Inputs
- `design/09-light-theme.md` (T10, accepted): token table, persistence, palettes, acceptance checks
- A12 owner decisions: 3D decode map stays a dark panel in both themes; info is neutral grey in light; pink chart series 5 is fine; the theme control goes on the right of the top bar (built in T12, not here)
- A13: the build is split. This task has no top-bar UI; T12 (Coder2, after T05) adds the control. Avoid the top bar and header components T05 is changing (`?network` middleware, header, picker); if you must touch the root layout for `data-theme`, keep the change minimal and say so in the handoff
- `apps/arkiv-agent/app/globals.css` `@theme` tokens, `design/01-visual-system.md`, chart and decode palettes named in the spec

## Milestones
- [ ] Light tokens: a light value for every token per the spec, applied under `data-theme="light"`; dark unchanged and still the default
- [ ] Persistence: cookie `theme` (dark | light | system), server-rendered `data-theme` with no flash; `system` resolved in CSS; a small exported helper T12's control will call to set the theme
- [ ] Palettes: chart series (spec order), status colours, decode legend rings; 3D map stays dark in both themes
- [ ] Tests and spec checks that don't need the control (tokens, contrast/axe on key pages with the cookie set, dark regression); list which of the 16 checks you ran and which are left for T12

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; dark theme visually unchanged
- [ ] Light theme reachable by setting the `theme` cookie, no flash on load
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

# T17 — Remove the footer theme switcher

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch fix/footer-theme, worktree ~/dev/worktrees/arkiv-agent-footer-theme (from main; never push)

## Inputs
- A19 (owner, verbatim): "the theme switcher is duplicated. Remove it from the footer, the header is fine."
- Footer row: `apps/arkiv-agent/components/shell/theme-footer.tsx`, rendered in `app/layout.tsx`. Header button: `components/shell/theme-menu.tsx` (hidden below 400 px per design/09)
- After removal, phones (below 400 px) set the theme only through the command palette (Search button / ⌘K theme commands). Keep those working
- e2e `apps/arkiv-agent/e2e/theme.e2e.ts` checks 7 and 8 use the footer; design/09 sections "Footer" and "Below 400 px" describe it

## Milestones
- [ ] Footer theme row removed at every width (component deleted if unused); header button and palette commands unchanged
- [ ] e2e checks 7 and 8 updated (375 px: theme set via the palette, no overflow); design/09 notes updated to cite A19
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Amendments
- 2026-12-05T11:09:30Z A21 (owner): option A. Keep the footer theme row on phones only (below 400 px); remove it at 400 px and up, where the header theme button shows. Update e2e checks 7 and 8 and design/09 to match.

## Progress log

## Handoff

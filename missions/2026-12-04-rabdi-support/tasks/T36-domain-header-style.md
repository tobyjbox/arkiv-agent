# T36 — Decode picker: domain headers read as headings (A32)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** — (base: main, current tip; do after T31 if T31 is in progress)
- **Workspace:** branch fix/domain-header-style, worktree ~/dev/worktrees/arkiv-agent-domain-header-style (from main; never push)

## Inputs
- Owner (A32, `inbox/A32-domain-header-style.md`): five numbered changes to the By domain view's domain headers
- Code: apps/arkiv-agent/components/decode/project-panel.tsx, domain `<h3>` (~l.74), `PickRow`, "Show all N" button

## Milestones
- [ ] Changes 1-5 exactly as the owner listed (no dot on headers; header text at the dots' left edge; 24 px + 1 px border.subtle rule above every header but the first, 8 px to the first row, row spacing unchanged; label style in text.tertiary with tabular right-aligned count; "Show all N" aligned with project names)
- [ ] Gate green; handoff with measured offsets (header text x = row dot x; "Show all" x = row name x; gaps 24/8 px) in light and dark

## Acceptance criteria
- [ ] Theme tokens only; light and dark; 375 px; existing picker e2e still green
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

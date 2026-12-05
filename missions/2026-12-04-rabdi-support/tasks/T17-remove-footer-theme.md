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

## Progress log
- 2026-12-05T10:54:45Z claimed (board 7757202, local main).
- 2026-12-05T10:56Z WIP 67e797b: footer row removed (ThemeFooter deleted, unused `short` labels dropped); e2e checks 7 and 8 no longer use the footer. Unit 741, typecheck green.
- 2026-12-05T10:56Z BLOCKED (decision): after removal, a touch-only phone below 400 px has no way to change the theme. The input assumed a Search button on phones, but the Search button is `hidden md:flex` (none below 768 px) and the header theme button is `max-[399px]:hidden`. Measured at 375 px: both are display none; row 1's left group ends at 209 px and the right group starts at 228 px, so a 44 px button (+16 px gap) doesn't fit beside the sync indicator. Only ⌘K reaches the palette, which a phone has no key for. Waits on: Orchestrator, with the owner if needed, to pick one:
  A. Keep the footer theme row on phones only (below 400 px), removed at 400 px and up where the header button exists. Smallest change; departs from the letter of A19 on phones.
  B. Put the theme button at the end of row 2 (the full-width nav row) below 400 px. No footer row; a small design/09 change.
  C. Add a phone palette trigger (search icon) to row 1 below md, so the palette's theme commands are reachable. Same row 1 space problem as the theme button; likely needs B-style placement.
  D. Accept that phones below 400 px can't change the theme (dark default; 400 px and wider unchanged).
  Recommendation: A (keeps a findable route on phones, removes the duplicate wherever the header button shows). Next action: Orchestrator.
- 2026-12-05T10:57Z notify intent: T17 + blocker evidence 9e7c40e02e517b05f1b7297cbeeeacef1f3e4dc5 + blocked. Recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (ak-orch.sh thread verified), route ak-nudge.sh send --kind blocked, board b269f8b. Attempt state: pending.
- 2026-12-05T10:57Z notify result: queued (watcher live), ak-nudge message 8254CFA9-A8DB-4485-A017-A75D1FD11CAE. Not delivered or acknowledged; pickup also via board scan.

- 2026-12-05T11:12Z resumed per A21 (option A). 9495b53: ThemeFooter restored from the T17 base, hidden from 400 px; e2e check 7 uses footer + ⌘K at 375; a new 400 px test asserts no footer row; check 8 has no footer step; design/09 cites A19, A21. Remaining: gate (unit, typecheck, build, e2e; worktree has no data/ yet), progress 2/3, handoff. Parked for a context respawn, not done.

## Handoff

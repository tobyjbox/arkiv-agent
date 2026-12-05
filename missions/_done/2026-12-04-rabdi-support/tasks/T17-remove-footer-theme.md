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
- [x] Footer theme row removed at every width (component deleted if unused); header button and palette commands unchanged (amended by A21: kept below 400 px, see Handoff)
- [x] e2e checks 7 and 8 updated (375 px: theme set via the palette, no overflow); design/09 notes updated to cite A19
- [x] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Amendments
- 2026-12-05T11:09:30Z A21 (owner): option A. Keep the footer theme row on phones only (below 400 px); remove it at 400 px and up, where the header theme button shows. Update e2e checks 7 and 8 and design/09 to match.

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
- 2026-12-05T11:15Z gate: unit 741, typecheck, build green; e2e 44/47 (the same 3 env failures as main here: financials calculator, price chart x2; all theme checks pass). M2, M3. Handoff written.

## Handoff
**Candidate:** fix/footer-theme (implementation 9495b53; this handoff commit on top). Worktree ~/dev/worktrees/arkiv-agent-footer-theme. Not pushed.

**What changed**
- `components/shell/theme-footer.tsx`: the footer Theme row shows below 400 px only (`min-[400px]:hidden` on its root), where the top bar has no theme button; 44 px targets throughout. At 400 px and wider the header button is the one theme control (A19).
- `e2e/theme.e2e.ts`: check 7 (375 px) changes the theme through the footer row (arrow keys, roving focus) and ⌘K, with no overflow; a new "400 px and wider" test asserts the header button shows and the footer row is hidden; check 8 no longer has a footer step.
- `design/09-light-theme.md`: the "375 px", "Footer" sections and checks 7 and 16 cite A19 and A21.

**Deviation from the task spec (flagged):** milestone 1 and the A19 wording say "remove at every width". Per the A21 decision (option A) the row stays on phones below 400 px, because there a touch phone has no other theme route (Search button hidden below md, header theme button hidden below 400 px, ⌘K needs a keyboard). See the BLOCKED entry in the Progress log.

**How to verify**
- `pnpm test` (741), `pnpm typecheck`, `pnpm build`.
- `pnpm exec playwright test e2e/theme.e2e.ts` in apps/arkiv-agent; full suite here 44/47, the 3 failures match main in this environment.
- Manual: at 375 px the footer shows Theme Dark/Light/System; at 400 px and up it is gone and the header button works.

**Checks:** no new dependencies; no Arkiv friction found (feedback log unchanged).

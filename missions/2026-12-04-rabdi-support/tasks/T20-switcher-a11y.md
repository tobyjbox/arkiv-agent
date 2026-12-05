# T20 — Network switcher focus and 375 px menu (T06 Q3, Q4)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (QA findings from T06; base: main, current tip)
- **Workspace:** branch fix/switcher-a11y, worktree ~/dev/worktrees/arkiv-agent-switcher-a11y (from main; never push)

## Inputs
- T06 QA handoff (`tasks/T06-qa.md`, Handoff section, "Findings (reproduction)"): each finding below has its repro there
- Q3 (medium): focus not kept on the network chip after a switch (design/08 l.79); add the assertion to network.e2e.ts
- Q4 (medium): network menu overflows at 375 px (design/08 check 9, l.45 width calc(100vw − 32px)); add an e2e that opens the menu at 375 px

## Milestones
- [x] Fix each finding listed above, with a test that fails before and passes after
- [x] Re-run each finding's repro from the T06 handoff and record the result
- [x] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main (46/46 per T06)
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:07:59Z claimed (board 1998b76, local main).
- 2026-12-05T11:10Z fix ccdee97 (Q3, Q4); the new e2e assertions failed on the build without the component change (focus: toBeFocused failed; menu: x not 16). M1, M2.
- 2026-12-05T11:11Z gate: unit 744 (+3), typecheck, build; e2e 44/47 (same 3 env failures as main here). M3. Handoff written.

## Handoff
**Candidate:** fix/switcher-a11y (fix ccdee97; this handoff commit on top). Worktree ~/dev/worktrees/arkiv-agent-switcher-a11y. Not pushed.

**What changed**
- **Q3:** before the full-load switch, the network picker sets a sessionStorage flag (`arkiv-agent:focus-network-chip`); on the new page the chip takes focus and clears the flag (design/08 l.79). Storage blocked: focus starts at the top as on any load. Palette switches don't set it.
- **Q4:** `menuBox(chipLeft, viewport)` (lib/menu-box.ts) gives 320 px under the chip, or below 640 px the viewport less 16 px gutters, shifted left only as far as needed. It is measured on open and applied as inline width and left (dynamic, so not a class). At 375 px: x 16, width 343, right 359.
- **Tests:** lib/menu-box.test.ts (3). network.e2e.ts: the switch test now switches by keyboard (Enter, ↓, Enter) and asserts focus on the new chip. A new 375 px test opens the menu and asserts x 16, width 343, below the chip and no page overflow. Both e2e assertions failed on the build without the fix.

**Repros:** Q3 (keyboard switch from /insights, then focus) passes in e2e. Q4 (375 px open menu): left 16, width 343, scrollWidth ≤ 375; passes in e2e.

**Gate:** unit 744/744; typecheck and build green; e2e in installed Chrome 44/47. The 3 failures (financials calculator, price chart x2) are the known environment failures on main here; T06 got 46/46 with its own data. No new dependencies. No Arkiv friction.

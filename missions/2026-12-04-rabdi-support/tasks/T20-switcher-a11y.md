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
- [ ] Fix each finding listed above, with a test that fails before and passes after
- [ ] Re-run each finding's repro from the T06 handoff and record the result
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main (46/46 per T06)
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

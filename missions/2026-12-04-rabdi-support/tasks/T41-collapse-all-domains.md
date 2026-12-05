# T41 — Collapse all / expand all in the Decode picker, By domain (A38)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T39 (same worker)
- **Workspace:** branch feat/collapse-all-domains, worktree ~/dev/worktrees/arkiv-agent-collapse-all-domains (from main once T39 is merged; never push)

## Inputs
- Owner (A38): a "collapse all" control in the project list pane when grouped by domain
- Code: apps/arkiv-agent/components/decode/project-panel.tsx (By domain view: groups, `open` set for "Show all N", GROUP_PREVIEW); T36 header styling (design per A32: quiet headers, no dot); Coder2's T38 may also touch this file: merge carefully

## Milestones
- [ ] Each domain header becomes a disclosure toggle (chevron, `aria-expanded`, button inside the h3): collapsed shows the header only; expanded shows the preview rows plus "Show all N" as today
- [ ] A "Collapse all" / "Expand all" control at the top of the By domain list (one button that flips; label reflects state); state remembered for the session
- [ ] Keep T36's look (no dot, outdent, rule, text.tertiary); chevron in text.tertiary; 44 px targets at 375 px
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Keyboard: Enter/Space toggle a group; focus stays on the toggle; screen reader hears "AI agents and compute, 32 projects, collapsed"
- [ ] Existing picker e2e (incl. T36's measurements) still pass; new e2e for collapse all / expand all and a single group
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

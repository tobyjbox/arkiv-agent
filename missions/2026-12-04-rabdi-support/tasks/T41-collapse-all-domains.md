# T41 — Collapse all / expand all in the Decode picker, By domain (A38)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T39 (same worker)
- **Workspace:** branch feat/collapse-all-domains, worktree ~/dev/worktrees/arkiv-agent-collapse-all-domains (from main once T39 is merged; never push)

## Inputs
- Owner (A38): a "collapse all" control in the project list pane when grouped by domain
- Code: apps/arkiv-agent/components/decode/project-panel.tsx (By domain view: groups, `open` set for "Show all N", GROUP_PREVIEW); T36 header styling (design per A32: quiet headers, no dot); Coder2's T38 may also touch this file: merge carefully

## Milestones
- [x] Each domain header becomes a disclosure toggle (chevron, `aria-expanded`, button inside the h3): collapsed shows the header only; expanded shows the preview rows plus "Show all N" as today
- [x] A "Collapse all" / "Expand all" control at the top of the By domain list (one button that flips; label reflects state); state remembered for the session
- [x] Keep T36's look (no dot, outdent, rule, text.tertiary); chevron in text.tertiary; 44 px targets at 375 px
- [x] Gate green; handoff

## Acceptance criteria
- [ ] Keyboard: Enter/Space toggle a group; focus stays on the toggle; screen reader hears "AI agents and compute, 32 projects, collapsed"
- [ ] Existing picker e2e (incl. T36's measurements) still pass; new e2e for collapse all / expand all and a single group
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T20:13Z claimed (coder_claude-code_opus-5.5-med). Fold state helpers in lib/project-groups.ts; header disclosure + Collapse all in components/decode/project-panel.tsx.
- 2026-12-05T20:18Z implementation afd3f26; gate green (unit 842, typecheck, build; e2e 60 passed, 3 known env failures).
- 2026-12-05T20:19Z review 3/3: candidate afd3f26, board 1fb010a.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 1fb010a). Result: queued, watcher live, message 0A1827DF; pickup via the board.

## Handoff

**What changed** (branch feat/collapse-all-domains, worktree ~/dev/worktrees/arkiv-agent-collapse-all-domains, commit afd3f26)
- `apps/arkiv-agent/lib/project-groups.ts`: `COLLAPSED_KEY`, `readCollapsed` (junk and storage errors read as none folded), `toggleCollapsed`, `isAllCollapsed`. Tests in `lib/project-groups.test.ts` (+3).
- `apps/arkiv-agent/components/decode/project-panel.tsx` (By domain only):
  - Each `h3` holds a full-width disclosure `button`: `aria-expanded`, `aria-controls` the group's list, named by `aria-labelledby` (name + count) so a reader hears "AI agents and compute, 32 projects, collapsed". Enter/Space are native button keys, so focus stays on the toggle.
  - Folded: the list gets `hidden` and "Show all N" is not rendered; unfolded is exactly today's view (preview rows plus Show all N / Show fewer).
  - Chevron (lucide `ChevronDown`, already a dependency) right after the domain name, `text.tertiary` via currentColor, rotated -90° when folded (no transition under reduced motion). Placed after the name, not before it, so T36's measurements hold: name at the rows' dot edge, count in line with the rows' counts.
  - One "Collapse all" / "Expand all" control at the top right of the By domain list (accent caption, like Show all). It reads "Expand all" only when every domain is folded; a click folds all or opens all.
  - Folded domains stored in sessionStorage (`arkiv-agent:decode-picker-collapsed`): kept across reloads for the browser session, every domain open in a new session and on first paint.
  - 44 px targets below 400 px for both new buttons.
- `apps/arkiv-agent/e2e/project-picker.e2e.ts`: new test: keyboard Enter folds the first domain (focus kept, rows and Show all gone, next domain untouched), Space reopens, accessible name pattern, Collapse all folds all, reload keeps it, opening one by hand flips the label back, Expand all reopens all.

**Gate**: unit 842, typecheck, build green. E2e full run: 60 passed, 3 failed, all the known environment failures (financials calculator, price chart x2). Picker e2e 5/5, including T36's measurements (dark and light) and the 375 px 44 px / overflow check, all unchanged.

**How to verify**: Decode, picker, By domain: click or Enter/Space a domain heading; Collapse all / Expand all at the top; reload (state kept for the session).

**Deviations, flagged**
1. Chevron sits after the domain name rather than leading, to keep T36's outdent (name at the dot edge) and the count column.
2. "Remembered for the session" is sessionStorage (browser session), unlike the List/By domain choice, which is localStorage.
3. Checked in the browser in light at desktop width; 375 px and dark covered by e2e only.

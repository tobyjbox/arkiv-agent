# T01 — Sync indicator: progress bar under "History loading", hidden at 100%

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/history-progress-bar, worktree ~/dev/worktrees/arkiv-agent-history-progress-bar (created by the orchestrator from main); push this branch only

## Inputs
- Owner: "I want this to have a progress bar too" (header "History loading · 6%"); "while its not 100%, then hide the progress bar". Placement: thin bar under the label, inside the indicator.
- Code: `components/live/sync-indicator.tsx`, `lib/history-copy.ts`, `components/live/use-history-pace.ts`.

## Milestones
- [ ] Bar under the label, same percent as the text (floored), shown only while history is loading and not offline; long and 375 px short forms
- [ ] Accessibility: progressbar semantics or aria-hidden with the label carrying the value (say which and why); theme tokens for dark and light; no width transition under prefers-reduced-motion
- [ ] Unit test for the show/hide rule; no header layout shift; screenshots dark/light, desktop and 375 px (outside the repo)
- [ ] Gate green (unit, typecheck, build)

## Acceptance criteria
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Never run `playwright install`; don't stop or touch the running local stack on :3101 or the live index files (use another port for your own run)

## Progress log

## Handoff

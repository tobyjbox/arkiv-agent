# T01 — Sync indicator: progress bar under "History loading", hidden at 100%

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/history-progress-bar, worktree ~/dev/worktrees/arkiv-agent-history-progress-bar (created by the orchestrator from main); push this branch only

## Inputs
- Owner: "I want this to have a progress bar too" (header "History loading · 6%"); "while its not 100%, then hide the progress bar". Placement: thin bar under the label, inside the indicator.
- Code: `components/live/sync-indicator.tsx`, `lib/history-copy.ts`, `components/live/use-history-pace.ts`.

## Milestones
- [x] Bar under the label, same percent as the text (floored), shown only while history is loading and not offline; long and 375 px short forms
- [x] Accessibility: progressbar semantics or aria-hidden with the label carrying the value (say which and why); theme tokens for dark and light; no width transition under prefers-reduced-motion
- [x] Unit test for the show/hide rule; no header layout shift; screenshots dark/light, desktop and 375 px (outside the repo)
- [x] Gate green (unit, typecheck, build)

## Acceptance criteria
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Never run `playwright install`; don't stop or touch the running local stack on :3101 or the live index files (use another port for your own run)

## Progress log
- 2026-12-10T11:56:47Z claimed (board 09f1ba3 on feat/history-progress-bar).
- 2026-12-10T12:01:10Z impl f6ffb77; gate green (vitest 94 files / 922 tests, tsc, next build); screenshots taken on an own port (3196) against a scratch index, live :3101 and live index files untouched.

## Handoff
**What changed** (impl f6ffb77, branch feat/history-progress-bar):
- `apps/arkiv-agent/lib/history-copy.ts`: `showsHistoryBar(h)`: true only while `state === "loading"` and the floored percent is below 100.
- `apps/arkiv-agent/components/live/sync-indicator.tsx`: in the loading branch the label is wrapped in `relative inline-block`; the bar is `absolute inset-x-0 -bottom-1 h-0.5` under it, so it spans the visible label (long, short or pace form) and is out of flow. Fill width = `historyPercent` of the live percent (same number as the text). Offline is excluded as before (`isLoading` is false offline).
- `apps/arkiv-agent/lib/history-copy.test.ts`: show/hide rule (6, 99.9 -> shown; 100 loading, complete, not-built -> hidden).

**Accessibility choice:** `aria-hidden`, not `role="progressbar"`. The label already gives the value to AT (the sr-only full text, which also carries pace and finish time), so a progressbar would announce the percent twice in the header.

**Tokens:** fill `bg-warn` (matches the warn label and dot), track `bg-border-default` (`border-subtle` was close to invisible on the dark header). Measured: dark fill rgb(245,181,68) on rgb(42,52,71); light fill rgb(143,91,0) on rgb(209,213,219).

**Motion:** `transition-[width] duration-500 motion-reduce:transition-none`; the reduced-motion rule is in the built CSS. The browser pane can't emulate reduced motion, so QA should confirm it live (T02).

**Verified on :3196 (scratch index, Tiramisu at 6% loading, Rabdi complete):** bar shown at 6% on Tiramisu and absent on Rabdi (complete). Header height identical with and without the bar (57 px at 1280, 91 px at 375); no horizontal scroll at 375. Screenshots (outside the repo, not committed): `desktop-1280-dark.jpg`, `desktop-1280-light.jpg`, `mobile-375-dark.jpg`, `mobile-375-light.jpg` in the coder2 session scratchpad `t01-screens/`.

**How to verify:** unit `vitest run apps/arkiv-agent/lib/history-copy.test.ts`; live, Tiramisu or Rabdi while history loads: thin bar under "History loading · N%", gone at 100%/complete and while offline ("Sync paused").

**Deviations:** none from the spec. Notes: no new dependencies; no Arkiv friction found, so no feedback entry. pnpm isn't installed on this account, so I ran the gate with the main checkout's installed `node_modules` symlinked into the worktree (ignored locally through `.git/info/exclude`, not committed).

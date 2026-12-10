# T02 — QA: progress bar on the live local build

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** read-only against main after T01 merges; findings as notes here

## Inputs
- T01 handoff (merged b8c040e). Live local build on :3101 now runs merged main (rebuilt 2026-12-10T12:02:45Z); Rabdi replay in progress (~28%), so "loading" is observable on Rabdi; Tiramisu history is complete, so "complete" is observable there. Coder2 notes reduced motion could not be emulated in the browser pane.

## Milestones
- [ ] Loading state: bar present, matches the label percent; dark and light; desktop and 375 px; reduced motion
- [x] Complete state: bar absent (a network whose history is complete), offline: absent
- [x] No header layout shift; verdict with screenshots (outside the repo)

## Acceptance criteria
- [ ] No new dependencies; never `playwright install`; don't stop the :3101 stack
- [ ] No session IDs, emails or home paths in files or commits

## Progress log
- 2026-12-10T13:31:35Z claimed by arkiv-agent_QA_claude-code_opus-5.5-low; checked live :3101 (merged main).

## Handoff
**Verdict: PASS for complete state and layout; loading state NOT verified live (deviation).**

- **Loading state not observable.** Rabdi's history replay finished at 2026-12-10T13:10:26Z (read-only read of `SyncState.historyCompleteAtMs`), before this task was claimed; Tiramisu is complete too. No network on :3101 was loading, so the bar itself, its width vs label percent, and its colours could not be seen live. Milestone 1 stays open. To close it: a scratch index with history loading (as T01 used on :3196), or accept coder2's T01 evidence.
- **Complete state:** bar absent on Rabdi (dark, 1024 px) and Tiramisu (light, 375 px); `header .h-0.5` count 0.
- **No header shift:** header 57 px at desktop and 91 px at 375 px, same as coder2's with-bar measurements on :3196. No horizontal scroll at 375 px.
- **Reduced motion:** confirmed in the built CSS served by :3101: `@media (prefers-reduced-motion:reduce){.motion-reduce\:transition-none{transition-property:none}}`. Not seen on a moving bar (none loading). Tokens `.bg-warn`, `.h-0.5`, `.-bottom-1` present.
- **Offline:** not exercised (no loading network to hide); code path `isLoading` already false when offline (T01 review).
- **Out of scope, noted:** Rabdi catalogue at 1024 px has `scrollWidth` 1111 (horizontal scroll), likely the datasets table; not from T01.
- Screenshots are in the QA session scratchpad, not committed. No dependencies added; nothing on :3101 or in `data/` changed.

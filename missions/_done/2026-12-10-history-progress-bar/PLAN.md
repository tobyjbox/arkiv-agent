# PLAN — 2026-12-10-history-progress-bar

## Research (orchestrator, 2026-12-10T11:34:32Z)
- Header indicator: `apps/arkiv-agent/components/live/sync-indicator.tsx` (92 lines). While `history.state === "loading"` it shows `historySyncText` (`lib/history-copy.ts`): long "History loading · N%", short "History N%" at 375 px, plus pace/ETA in the tooltip. Percent comes from `useHistoryPace` (smoothed), floored by `historyPercent`.
- When history is complete the indicator shows the normal sync state, so "hide at 100%" falls out of the existing loading/complete switch.

## Scope
A thin determinate progress bar under the "History loading" label in the sync indicator, driven by the same percent as the text, shown only while history is loading; gone when complete (and when offline, as the label is).

## Non-goals
The history banner on chart pages; a full-width header bar; decode-queue progress; changing the percent's meaning.

## Tasks
- T01 (Coder2, fast; Coder is on rabdi-receipt-skip): progress bar in the sync indicator; accessible (`role="progressbar"` with value, or hidden from AT if the label already carries the value: say which); theme tokens for dark and light; 375 px; reduced motion (no animated width transition); unit test for the show/hide rule; screenshots.
- T02 (QA, fast, after T01 merged): verify on the live local build (:3101, Rabdi replay in progress now): dark/light, 375 px and desktop, reduced motion, hidden when complete (Tiramisu once decoded / complete), no layout shift in the header.

## Done criteria
- Bar visible and matching the label's percent while loading; absent when complete or offline.
- Dark and light contrast via the existing theme token tests; no new dependencies; unit, typecheck, build at baseline.
- QA pass; merged to main and pushed with hygiene.

Approval: owner in chat, 2026-12-10T11:55:51Z ("Approve plan").

## Amendments

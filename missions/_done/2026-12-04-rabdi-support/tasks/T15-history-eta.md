# T15 — History badge: throughput and projected completion

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (base: main, current tip)
- **Workspace:** branch feat/history-eta, worktree ~/dev/worktrees/arkiv-agent-history-eta (from main; never push)

## Inputs
- A17 (owner): "can we enrich that top bar a bit please to show throughput and projected completion time"
- Today the top-bar sync badge shows "History loading · N%" (copy in `apps/arkiv-agent/lib/history-copy.ts`, rendered from `app/layout.tsx`), with a tooltip "Last index sync … · block N · checks every 5 s · source: ArkivAgent index". Data comes from `historyView` / `historyStatus` in `apps/arkiv-agent/lib/history-status.ts` (percent, indexedBlock, chainHead)
- Observed on a live local Rabdi backfill: ~170 blocks/s, head ~1.54M, so ~2.5 h left. Rate varies with how busy a stretch of history is, so smooth it
- Precedent for rate and ETA from polled samples: `apps/arkiv-agent/lib/decode-progress.ts` (`track`, `rate`, `smoothEta`, `formatEta`); reuse its approach and honesty rules (no rate until enough samples; ETA moves at most 50% between samples)
- Design system: design/01-visual-system.md, design/02-feels-live.md, design/08-network-switcher.md (top bar); both themes (design/09)

## Milestones
- [x] Throughput (blocks/s, compact, e.g. "~170 blocks/s") and projected completion ("about 2 h 30 min left" and local finish time in the tooltip) computed from successive polls, smoothed, shown only when honest
- [x] Badge stays short at every width (top bar fits at 375 px; full detail in the tooltip and accessible name); no change once history is complete
- [x] Unit tests for rate and ETA; gate green; handoff with a screenshot description from a live backfill

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Works for both networks; Tiramisu (history complete) unchanged
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T10:21:08Z claimed (board 348cd83, local main).
- 2026-12-05T10:37:11Z impl 67a3dad: lib/history-pace.ts on the decode-progress tracker (made generic over the sample); unit 741 (+10), typecheck, build green. M1.
- 2026-12-05T10:50:00Z 58c3b28: measured the top bar; time left at lg overflowed 1024 px, so pace shows from xl only. 375 px unchanged. M2.
- 2026-12-05T10:58:00Z gate: unit 741, typecheck, build; e2e 43/46 (same 3 env failures as main). Live check done with a simulated cursor (real Rabdi backfill stalled). M3. Handoff written.

## Handoff
**Candidate:** feat/history-eta (impl 67a3dad, 58c3b28; this handoff commit on top). Worktree ~/dev/worktrees/arkiv-agent-history-eta. Not pushed.

**What changed**
- `apps/arkiv-agent/lib/history-pace.ts` (new, pure): each poll's cursor goes into the decode-progress tracker, with blocks left as the waiting count. Throughput is measured from the indexed block (blocks/s, 2 significant figures). ETA is blocks left at the net rate. Copy: "about 2 h 30 min left" (nearest 10 min past 90 min, days past 48 h) and a local finish time ("13:02", with the weekday when it isn't today). Same honesty rules as design/07: no rate before 3 polls over 30 s, no ETA before 60 s of progress, and the ETA moves at most 50% a poll.
- `lib/decode-progress.ts`: `Tracker`/`track` made generic over the sample type. Decode behaviour unchanged (its tests pass as is).
- `components/live/use-history-pace.ts` (new) and `sync-indicator.tsx`: the badge percentage now follows the polls instead of staying at the page load's value (same rounding rule: down, at most 99). Pace is stamped with poll time, so a stalled indexer reads as no progress and rate and ETA disappear. Pace is also hidden while delayed, stale or offline.
- Badge per width: 375 px "History 7%" (unchanged); sm to xl "History loading · 7%" (unchanged); xl and up "History loading · 7% · ~170 blocks/s · about 2 h 20 min left". Tooltip and accessible name (sr-only; the visible variants are aria-hidden) also add "finishes around 13:00".
- `lib/history-copy.ts`: `historySyncText(h, pace?)` adds `pace` and `full`.

**Gate**
- Unit 741/741 (+10: history-pace.test.ts, history-copy.test.ts); typecheck and build green.
- E2E in installed Chrome: 43/46. The 3 failures (financials calculator, price chart x2) are the known environment failures on main with the stale Tiramisu index copy. No e2e references the badge text.
- No new dependencies.

**Live check (screenshot description)** on this build (port 3150) with a copy of the Rabdi index whose cursor a script advanced at about 170 blocks/s, jittered, every 2 s. The tracker is stamped with poll times, so this exercises the same path as a real backfill.
- At 1280 px (dark and light): from about 35 s after load, the top bar shows "● History loading · 5% · ~170 blocks/s"; from about 95 s, "· about 2 h 20 min left". Tooltip: "History loading · 5% · ~170 blocks/s · about 2 h 20 min left · finishes around 13:02 · Last index sync … · block 66,126 · …". Light theme: same text in the existing warn token (rgb 143, 91, 0) on the light header.
- With the script stopped: about 30 s later, the badge is back to "History loading · 9%" with no rate or ETA.
- At 1024 and 768 px: "History loading · 7%". At 375 px: "History 7%"; the document is 375 px wide, with no overflow.
- Tiramisu (history complete): badge and tooltip unchanged ("Synced … · index not updating · block 2,778,999").

**Deviations and notes**
- The live check used a simulated cursor, not a live backfill. The only live Rabdi backfill (the main checkout's index, another session's process) has been stuck at block 61,500 since about 10:22Z: it still logs, but `indexed` doesn't move. I didn't touch it.
- A time-left-only variant at lg (1024 px) overflowed, so pace shows from xl only.
- Already on main, not from this task: at exactly 1024 px the top bar overflows by 10 px with "History loading · N%" (doc 1034 px, measured on main's server on port 3140 too). Candidate follow-up.
- Arkiv feedback: nothing new from this task. The stuck backfill's cause is unknown, so it isn't logged as Arkiv friction.

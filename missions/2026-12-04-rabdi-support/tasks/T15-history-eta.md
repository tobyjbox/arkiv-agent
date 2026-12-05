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
- [ ] Throughput (blocks/s, compact, e.g. "~170 blocks/s") and projected completion ("about 2 h 30 min left" and local finish time in the tooltip) computed from successive polls, smoothed, shown only when honest
- [ ] Badge stays short at every width (top bar fits at 375 px; full detail in the tooltip and accessible name); no change once history is complete
- [ ] Unit tests for rate and ETA; gate green; handoff with a screenshot description from a live backfill

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Works for both networks; Tiramisu (history complete) unchanged
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

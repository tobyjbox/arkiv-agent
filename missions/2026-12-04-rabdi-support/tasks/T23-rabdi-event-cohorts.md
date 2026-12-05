# T23 — Per-network event cohorts; ETHGlobal Mumbai on Rabdi (A24)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T22 (accepted)
- **Workspace:** branch feat/rabdi-cohorts, worktree ~/dev/worktrees/arkiv-agent-rabdi-cohorts (from main; never push)

## Inputs
- T22 spike (`tasks/T22-mumbai-cohort-spike.md`, Handoff section, "Matches" and "Proposal"): data shape, matches table, acceptance list
- Owner (A24): label "ETHGlobal Mumbai", day 2026-11-05, source https://hub.arkiv.network/ecosystem, network rabdi
- Code: packages/pulse/src/event-cohorts.json (now `[]`), `EventCohort` in packages/pulse/src/aggregate.ts, apps/arkiv-agent/app/insights/page.tsx:99 (hard-coded "Tiramisu only" notice), design/08 check 15

## Milestones
- [ ] `EventCohort` gains `network`; `projects` may list catalogue labels or lowercase creator wallets; cohorts filtered by network
- [ ] Add the ETHGlobal Mumbai cohort on Rabdi with at least the 7 high-confidence winners (AXIS, GraphPay, Any%, Bid3, GPU Pool, Lookout-Arkiv!, Stryde), wallets checked against the Rabdi index
- [ ] Notice shows only for a network with no cohorts and names the networks that have them; design/08 check 15 updated
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Pulse unit test: a cohort on each network shows each network only its own; a wallet in `projects` matches a creator-grouped project
- [ ] Rabdi Insights shows the ETHGlobal Mumbai row, no "aren't tracked" notice; Tiramisu Insights unchanged
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

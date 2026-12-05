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
- [x] `EventCohort` gains `network`; `projects` may list catalogue labels or lowercase creator wallets; cohorts filtered by network
- [x] Add the ETHGlobal Mumbai cohort on Rabdi with at least the 7 high-confidence winners (AXIS, GraphPay, Any%, Bid3, GPU Pool, Lookout-Arkiv!, Stryde), wallets checked against the Rabdi index
- [x] Notice shows only for a network with no cohorts and names the networks that have them; design/08 check 15 updated
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] Pulse unit test: a cohort on each network shows each network only its own; a wallet in `projects` matches a creator-grouped project
- [ ] Rabdi Insights shows the ETHGlobal Mumbai row, no "aren't tracked" notice; Tiramisu Insights unchanged
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T13:29Z claimed (board c0ec2ce, local main).
- 2026-12-05T13:35Z 8963444: `EventCohort.network`; members are a label, a creator wallet or a named wallet group (optional catalogue `search`); the indexer keeps each network's own cohorts; Insights notice per network; design/08 pattern and check 15. ETHGlobal Mumbai on Rabdi, 7 winners, 16 wallets from dataset prefixes in the Rabdi index (GraphPay by its `graphpay` label). Live check (worktree copies, aggregates recomputed): Rabdi lists "ETHGlobal Mumbai (7)", D7 2/7, no notice; Tiramisu weekly cohorts unchanged, notice points to Rabdi, "View on Rabdi" lands on #retention. M1-M3. Gate: unit 772, typecheck, build green; e2e running.

## Handoff

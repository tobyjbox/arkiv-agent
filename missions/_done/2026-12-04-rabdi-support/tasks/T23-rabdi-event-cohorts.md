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
- [x] Gate green; handoff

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
- 2026-12-05T13:37Z gate: unit 772, typecheck, build green; e2e 50/53 (the same 3 env failures as main here: financials calculator, price chart x2). M4. Handoff written.
- 2026-12-05T13:37Z notify intent: T23 + candidate 147ee998c77e32115e1ff047550f5e9ce0a08696 + review. Recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (ak-orch.sh thread verified), route ak-nudge.sh send --kind review, board 6d7c70f. Attempt state: pending.
- 2026-12-05T13:37Z notify result: queued (watcher live), ak-nudge message F1E92181-9FB7-4AAA-9A12-CADF95A0BD8F. Not delivered or acknowledged; pickup also via board scan.

## Handoff
**Candidate:** feat/rabdi-cohorts (implementation 8963444; this handoff commit on top). Worktree ~/dev/worktrees/arkiv-agent-rabdi-cohorts. Not pushed.

**What changed**
- `packages/pulse/src/aggregate.ts`: `EventCohort` gains `network`. A member (`CohortMember`) is a catalogue label, a creator wallet (40 hex, any case; matches a creator-grouped project), or `{ name, wallets, search? }` for one project with several wallets. Wallet members are scored on those wallets' own writes, labelled or not. `cohortsOn(all, network)` keeps one network's cohorts.
- `packages/pulse/src/pulse.ts`: the indexer stores only the active network's cohorts; `cohortNetworks()` lists the networks that have cohorts.
- `packages/pulse/src/event-cohorts.json`: ETHGlobal Mumbai, 2026-11-05, hub source, network rabdi; the 7 high-confidence winners (AXIS, GraphPay, Any%, Bid3, GPU Pool, Lookout-Arkiv!, Stryde). The wallets are the creators of each project's T22 dataset prefixes in the Rabdi index; GraphPay is its `graphpay` label (its 3 wallets carry no other label).
- `app/insights/page.tsx`: the notice shows only on a network with no cohorts and names the networks that have them; no hard-coded Tiramisu. `components/pulse/retention.tsx`: a project row links to the catalogue by `search` when set (e.g. "Any%" links to `anypercent.`).
- `design/08`: "Not on this network" pattern and check 15 rewritten for per-network cohorts (A24).
- Tests: `packages/pulse/test/aggregate.test.ts` adds a cohort on each network (each sees only its own) and wallet members (a creator wallet, and a named group of two wallets).

**Deviations (flagged)**
1. Members can also be `{ name, wallets, search? }`, not only strings: 6 of the 7 winners write from 2 or 3 wallets, and listing each wallet separately would count one team as several projects and show addresses instead of names. Plain label and wallet strings work as the spec says.
2. Tiramisu Insights now shows the notice ("aren't tracked on Tiramisu ... Rabdi only. View on Rabdi") instead of the "No hackathon cohorts yet" hint. Milestone 3 asks for this (notice on any network with no cohorts); acceptance "Tiramisu Insights unchanged" holds for its totals and weekly cohorts. Say if the owner wants Tiramisu without the notice.
3. Mergit (medium) and Haven (low) left out, as the spec's minimum is the 7 high-confidence winners.

**How to verify**
- `pnpm test` (772), `pnpm typecheck`, `pnpm build`.
- Cohorts are stored with the aggregates: run `pnpm aggregates --network rabdi` (and `tiramisu`) on an index, then open `/insights?network=rabdi`: the Cohort menu lists "ETHGlobal Mumbai (7)" with no notice (here D7 2 of 7, D14 1 of 7). `/insights?network=tiramisu`: weekly cohorts as before, the notice points to Rabdi, "View on Rabdi" lands on #retention.
- Full e2e here 50/53; the 3 failures match main in this environment.

**Checks:** no new dependencies. No new Arkiv friction beyond F13 (hub publishes no wallets, so matching uses dataset prefixes); feedback log unchanged. Note: an event cohort's summary line says "after their first write", inherited copy that reads oddly when day 0 is the event day; not changed here.

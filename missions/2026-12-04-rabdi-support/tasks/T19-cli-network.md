# T19 — CLI network flags and command hints (T06 Q1, Q2, Q5, Q6)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (QA findings from T06; base: main, current tip)
- **Workspace:** branch fix/cli-network, worktree ~/dev/worktrees/arkiv-agent-cli-network (from main; never push)

## Inputs
- T06 QA handoff (`tasks/T06-qa.md` ## Handoff
**Candidate:** fix/cli-network (fixes 0d7c7f6, b82237b, 6750e6f; this handoff commit on top). Worktree ~/dev/worktrees/arkiv-agent-cli-network. Not pushed.

**What changed, per finding**
- **Q1:** `aggregatesCommand(argv)` (packages/indexer/src/aggregates.ts) parses `--network` with `cliNetwork` and sets the process default, so both the file written and the history read belong to that network. aggregates-cli.ts calls it. Test: test/aggregates-cli.test.ts (two temp indexes at blocks 900 and 500). With the fix commented out it reports block 900 and fails.
- **Q2:** `cliCommand(cmd, network)` in lib/network.ts. Every UI hint now names the page's network: results-pending (now an async server component reading `pageNetwork()`), the catalogue's first-run line, Insights "needs sampled fees", the Financials "Run pnpm fees", the sync-indicator stale tooltip and the decode-progress stale tip. The network is always named, not only off the default: the CLIs default to Rabdi unless `ARKIV_NETWORK` is set, so naming it is right either way, and it matches the index-not-built panel. The tooltip lost its literal backticks around the command. Not changed: decode-view's "pnpm live" (it runs both networks) and lib/db.ts's 503 message (already named).
- **Q5:** `pickerStatus` (lib/picker-status.ts, used by the layout's statusLine) says "Not updating · block N" once the index is older than the sync indicator's stale threshold (OFFLINE_AFTER_S, 120 s), instead of "Live · block N". History-loading and not-built lines are unchanged.
- **Q6:** `interpretedAnnouncement` (components/ask/plan.ts): "1 condition", "1 word"; plural otherwise.
- **First-run copy:** `FIRST_RUN` moved to lib/first-run.ts. Rabdi: "about an hour with an access key (ARKIV_RABDI_ACCESS_KEY, keyed and public endpoints in parallel), several hours on the public endpoint alone", matching A11 and the README.

**Repros re-run** (this build on port 3152, against copies of the live Rabdi index and the Tiramisu index in this worktree's gitignored data/):
- Q1: `pnpm aggregates --network rabdi` printed "stored the rabdi … for block 271500". The Rabdi copy's Aggregate rows were updated; the Tiramisu copy's `max(computedAtMs)` was unchanged. `--network nope` gives "--network must be one of rabdi, tiramisu".
- Q2: on /catalogue?network=tiramisu, the sync tooltip ends "start pnpm index --network tiramisu --watch to keep it live". The other hints are covered by unit tests and typecheck; their pages didn't show those states with this data.
- Q5: the Tiramisu page's menu reads "Rabdi | History loading · 17%" and "Tiramisu | Not updating · block 2,778,999", while the sync indicator says "Synced 16 h ago · index not updating". They agree.
- Q6: unit-tested only. A live repro needs an Ask call (LLM and Rabdi RPC), so I didn't run one.

**Gate:** unit 749/749 (+8 across 5 new test files); typecheck and build green. E2E in installed Chrome: 43/46. The 3 failures (financials calculator, price chart x2) are the same as on main in this environment; T06 got 46/46 with its own data. No new dependencies. No Arkiv friction found.
, "Findings (reproduction)"): each finding below has its repro there
- Q1 (medium): `pnpm aggregates` ignores `--network` (packages/indexer/src/aggregates-cli.ts); use cliNetwork() + setDefaultNetwork like fees.ts/verify.ts
- Q2 (low): UI command hints omit `--network` (results-pending.tsx, sync-indicator.tsx:25, decode-progress.tsx:72, insights/page.tsx:92, catalogue/page.tsx:27); add `--network tiramisu` off the default network, as index-not-built.tsx does
- Q5 (low): network menu says Tiramisu "Live · block N" while the sync indicator says "index not updating"; make them agree
- Q6 (trivial): "Interpreted as 1 conditions." plural
- Also: index-not-built.tsx Rabdi copy still says the first run uses the public endpoint and takes several hours; with an access key it runs keyed + public in parallel (A11). Make it accurate for both cases

## Milestones
- [x] Fix each finding listed above, with a test that fails before and passes after
- [x] Re-run each finding's repro from the T06 handoff and record the result
- [x] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main (46/46 per T06)
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:02:17Z claimed (board 7675ff1, local main).
- 2026-12-05T11:05Z fixes: Q1 0d7c7f6; Q2, Q5, Q6 b82237b; first-run copy 6750e6f. Unit 749 (+8), typecheck, build green. M1.
- 2026-12-05T11:06Z repros re-run (index copies in this worktree's data/, gitignored): Q1, Q2 and Q5 pass live; Q6 unit-tested only. M2.
- 2026-12-05T11:07Z gate: unit 749, typecheck, build; e2e 43/46 (same 3 env failures as main here). M3. Handoff written.

## Handoff

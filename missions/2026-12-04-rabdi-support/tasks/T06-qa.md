# T06 — QA: both networks, Tiramisu regression

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T05
- **Workspace:** read-only review of main after T05 merges (port 3125)

## Milestones
- [x] Tiramisu regression against the pre-mission main: every page and Ask examples
- [x] Rabdi: every page per the gate decision; gaps labelled, nothing broken; rate-limit behaviour
- [x] Switcher per T02 checks, 375 px, keyboard; findings as a list for the Orchestrator
- [ ] Full e2e run (all suites, incl. T05's) with the repo config (installed Google Chrome, sandbox on; do not run `playwright install`) against a live Tiramisu index with fees; each failure labelled environment or code (carried from T13 M3, orchestrator)

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] Findings filed in Handoff with reproduction steps; no code changes
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T08:22:27Z M1 done: pre-mission main (c3b07d6~1) on :3124 vs main on :3125 ?network=tiramisu, same index snapshot synced. Catalogue: 466 rows, ids and last-write blocks identical; age text gaps come from the two servers' different sync times (writeAgeSeconds unchanged). Insights, Financials, Decode, Ask: only intended network wording, theme control and footer. All 5 Ask examples give identical queries.
- 2026-12-05T08:24:35Z M3 partial: design/08 checks 1, 2, 4, 6, 7 (except focus), 8, 11 pass; 9 hit area passes. Findings so far: Q1 aggregates CLI ignores --network; Q2 UI command hints lack --network; Q3 focus not kept on the chip after a switch; Q4 menu overflows at 375 px; Q5 menu says Live for a stale index. Waiting on the Rabdi backfill (~6%) for the Rabdi page checks and e2e.
- 2026-12-05T10:58:56Z M2, M3 done after the Rabdi backfill (1889 datasets). Fault injection on local ports with env overrides: index missing, unreachable RPC, local 429 stub. New findings Q6-Q9 (Ask copy, page size 50 not 100, 429 wait hard-coded at 20 s with Retry enabled at once, unreachable shown as 'Arkiv returned an error'). No key or RPC URL in UI, console or logs. M4 e2e running.

## Handoff


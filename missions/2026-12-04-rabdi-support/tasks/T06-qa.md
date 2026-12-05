# T06 — QA: both networks, Tiramisu regression

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T05
- **Workspace:** read-only review of main after T05 merges (port 3125)

## Milestones
- [ ] Tiramisu regression against the pre-mission main: every page and Ask examples
- [ ] Rabdi: every page per the gate decision; gaps labelled, nothing broken; rate-limit behaviour
- [ ] Switcher per T02 checks, 375 px, keyboard; findings as a list for the Orchestrator
- [ ] Full e2e run (all suites, incl. T05's) with the repo config (installed Google Chrome, sandbox on; do not run `playwright install`) against a live Tiramisu index with fees; each failure labelled environment or code (carried from T13 M3, orchestrator)

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] Findings filed in Handoff with reproduction steps; no code changes
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff


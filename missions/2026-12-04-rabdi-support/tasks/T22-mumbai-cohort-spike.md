# T22 — Spike: Mumbai DevConn hackathon cohort on Rabdi

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** read-only; findings in this file (branch review/mumbai-spike if you commit)

## Inputs
- A22 (owner): "the Mumbai hackathon was done on rabdi afaik" / "yes adda spike for Mumbai DevConn cohort task"
- Event cohorts are a hand-curated list with a public source per event: `packages/pulse/src/event-cohorts.json` (currently `[]`), type `EventCohort = { id, label, day, source, projects: string[] }` in `packages/pulse/src/aggregate.ts`. It has no network field. `apps/arkiv-agent/app/insights/page.tsx:99` shows "cohort data for Tiramisu only" off Tiramisu (wrong today)
- Rabdi is being backfilled locally (main checkout `data/arkiv-agent-rabdi.db`); project labels and wallets are queryable read-only there. "devcon-spots" already appears as a Rabdi project

## Milestones
- [ ] Sources: public, citable pages for the event (official name, dates, city, which Arkiv network was used, list of participating or winning projects). Quote at most short facts; record URLs
- [ ] Matching: which Rabdi project labels or wallets correspond to those projects; confidence per match; what can't be matched and why
- [ ] Proposal: per-network event cohort data shape (e.g. add `network`), the notice fix, and the build task's acceptance criteria; findings in Handoff for the Orchestrator

## Acceptance criteria
- [ ] Every claim has a cited public source; no personal data beyond what projects publish themselves
- [ ] No code changes
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

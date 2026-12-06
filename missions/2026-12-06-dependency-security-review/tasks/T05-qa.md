# T05 — QA regression after upgrades and policy

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T03, T04
- **Workspace:** read-only review of main after both merge

## Milestones
- [ ] Both networks, every page (Catalogue, Insights, Financials, Ask, Decode), against the pre-mission main
- [ ] Indexer smoke on both networks (start, tail, aggregates)
- [ ] Full e2e with the repo config (installed Chrome); each failure labelled environment or code

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

# T01: By domain picker: show the Unclear group and a grand total

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/domain-unclear, worktree ~/dev/worktrees/arkiv-agent-domain-unclear (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-14-domain-unclear/PLAN.md` (Decisions + T01). BRIEF has the owner's words.
- Code: `apps/arkiv-agent/components/decode/project-panel.tsx` (Overview, ~line 68 filter, ~line 98 copy, ~line 110 domain groups); `apps/arkiv-agent/lib/project-groups.ts` (groupByDomain skips "unclear").
- Note: `decoded` also feeds the List view and writerScope; keep those unchanged.

## Milestones
- [ ] Unclear group in By domain: last, same behaviour as other groups (preview, Show all, fold, Expand all), count shown; intro copy updated
- [ ] Grand total row under the last group: "Total" with the sum of all group counts incl. Unclear (PLAN Decisions)
- [ ] Unit tests (groupByDomain: Unclear last regardless of size) and e2e (group present and last, a row opens its project; total equals the sum of group counts); checked on Rabdi, Tiramisu, Sorbet

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and e2e against :3101 (E2E_REUSE_SERVER=1) for the touched specs
- [ ] List and By writer views unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-14T13:36:57Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-domain-unclear

## Handoff

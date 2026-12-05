# T30 — UX spec: showing "Project Name Inferred" (A23)

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** — (base: main, current tip; runs alongside T29)
- **Workspace:** branch spec/name-inferred-ux, worktree ~/dev/worktrees/arkiv-agent-name-inferred-ux (from main; never push). Output: design/10-project-name-inferred.md

## Inputs
- Owner (A23): infer a name for unnamed projects and use it throughout the app as "Project Name Inferred"
- Today unnamed projects show a shortened wallet (0x532c…b047) in: Catalogue, Insights (retention, project lists), Financials, Ask results, Decode picker / By domain / map labels / project pane, search (map-search, command palette)
- Existing design docs in design/ (e.g. 08 network switcher, 09 light theme) for format and tokens

## Milestones
- [ ] Inventory every place a project name or wallet stands in for one (file + screen), with screenshots described
- [ ] Spec the inferred-name treatment: visual marker (e.g. italic + "inferred" chip or ≈ prefix), tooltip/pane copy showing the evidence and the wallet, how search matches it, sorting, what happens when a real label appears later, accessibility wording
- [ ] Numbered checks a QA run can tick (light and dark, 375 px, screen reader)
- [ ] Handoff

## Acceptance criteria
- [ ] An inferred name can never be mistaken for a real label anywhere
- [ ] Theme tokens only; contrast via the existing token tests (no axe-core, A15)
- [ ] No code changes
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

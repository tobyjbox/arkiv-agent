# T33 — Project Name Inferred B2: Catalogue and search (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T32
- **Workspace:** branch feat/name-inferred-catalogue, worktree ~/dev/worktrees/arkiv-agent-name-inferred-catalogue (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: catalogue rows and project filter (dataset-row.tsx, catalogue-view.tsx), dataset page header and breadcrumb (catalogue/[id]/page.tsx), command palette and map-search (inferred names ranked below real labels), per design/10.

## Milestones
- [ ] Marked name in every catalogue place listed in design/10 for this area, with evidence tooltip and "same name on N other wallets" link
- [ ] Search matches inferred names, ranked below real labels; A–Z sort ignores the ≈
- [ ] design/10 QA checks for these places pass (list which); gate green; handoff

## Acceptance criteria
- [ ] An inferred name is never shown bare (marker everywhere, screen reader "Name, inferred name")
- [ ] Light and dark, 375 px
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

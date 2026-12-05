# T35 — Project Name Inferred B4: Insights and Financials (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T33
- **Workspace:** branch feat/name-inferred-pulse, worktree ~/dev/worktrees/arkiv-agent-name-inferred-pulse (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: store `inferredName`, `inferredFrom`, `inferredConfidence` on stored project rows in pulse aggregates (packages/pulse aggregate.ts, pulse.ts; packages/projects/src/projects.ts) using the T32 function on each wallet's distinct kind values; show marked in Insights retention and project lists and Financials project rows, per design/10.

## Milestones
- [ ] Stored inferred columns (migration safe on existing indexes; `pnpm aggregates --network <n>` fills them)
- [ ] Insights and Financials places marked per design/10
- [ ] design/10 QA checks for these places pass; gate green; handoff

## Acceptance criteria
- [ ] Insights does not wait on the catalogue build (no join at render)
- [ ] Cohort matching unchanged (wallet/label based)
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

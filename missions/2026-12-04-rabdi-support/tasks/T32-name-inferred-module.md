# T32 — Project Name Inferred B1: naming module and catalogue field (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/name-inferred-module, worktree ~/dev/worktrees/arkiv-agent-name-inferred-module (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: packages/catalogue/src/infer-name.ts (pure `inferProjectName`), `inferred` on creator Attributions in types.ts, run once per creator-grouped project in load.ts `build`; override map for known spellings (AXIS, Any%, AutoNex, plus T23 named members). No UI.

## Milestones
- [ ] Module and override map, ported from the prototype
- [ ] `inferred` field on creator Attributions in the catalogue build; label/labelAttr unchanged
- [ ] Unit tests from T29 cases: Stryde refused, dutube-poc → Dutube, event names refused, lone `_` head, ENS parent, app id, generic heads, threshold 0.5 vs 0.4 hint, `sharedWith`
- [ ] Gate green; handoff with Rabdi and Tiramisu counts re-run

## Acceptance criteria
- [ ] Counts match T29 within a few percent on the current indexes (say why if not)
- [ ] Nothing that means "real label" (label, labelAttr, cohort matching, URLs) carries the inferred name
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

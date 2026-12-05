# T34 — Project Name Inferred B3: Decode and Ask (A31)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T32, T31, T36 (T36 also edits project-panel.tsx)
- **Workspace:** branch feat/name-inferred-decode-ask, worktree ~/dev/worktrees/arkiv-agent-name-inferred-decode-ask (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: packages/decode/src/assemble.ts carries `inferred`; Decode picker, By domain, 3D map labels (plain-text form on canvas), project pane, record summary, patterns; Ask scope picker and results; per design/10. Start from main after T31 (universe speed-ups) merged, since both touch graph-3d/graph-scene.

## Milestones
- [ ] assemble carries `inferred`; Decode places marked per design/10, incl. canvas labels
- [ ] Ask scope picker and results marked; queries still use the wallet
- [ ] design/10 QA checks for these places pass (list which); gate green; handoff

## Acceptance criteria
- [ ] An inferred name is never shown bare; map-search ranks real labels first
- [ ] No regression of T31 frame rates (quick re-run of the Rabdi select measurement)
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

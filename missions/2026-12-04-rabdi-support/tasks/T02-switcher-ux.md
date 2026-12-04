# T02 — Network switcher UX spec

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** T01 + owner gate
- **Workspace:** spec as `design/NN-network-switcher.md` on branch feat/rabdi-ux (worktree created at release; never push)

## Inputs
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- BRIEF.md (switcher in the UI, Rabdi default), T01 `docs/rabdi-spike.md` feature matrix, existing `design/` specs and header in `apps/arkiv-agent/app/layout.tsx`

## Milestones
- [ ] Picker: placement, labels (Rabdi / Tiramisu, which is default, "testnet"), 375 px, keyboard, how the choice persists and shows in the URL
- [ ] Per-network states: explorer and data-explorer links, a feature not available on one network, network still indexing, network unreachable or rate limited
- [ ] Spec written with acceptance checks the coder and QA can verify

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] Spec covers every page in the app; no code
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff


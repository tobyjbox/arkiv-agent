# T11 — Decode universe view from the profile

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T05 (rewired by orchestrator; edge tally comes from T06, agree the shape in board Notes)
- **Workspace:** branch feat/decode-profile, worktree ~/dev/worktrees/arkiv-agent-decode-from-profile (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] `assembleDecode` profile input (datasets with precomputed edges)
- [ ] Profiler edge tally with distinct-target resolution and implicit-ref sampling (with T06 if simpler)
- [ ] Node-backed record cloud on `genesisSeeded` networks; caption copy per design/11
- [ ] Tests; Decode on Rabdi and Tiramisu unchanged

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

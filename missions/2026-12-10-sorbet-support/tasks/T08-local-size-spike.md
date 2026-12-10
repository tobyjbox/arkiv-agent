# T08 — Spike: support Sorbet's seeded data without ~31 GB on the owner's machine

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch spike/sorbet-size, worktree ~/dev/worktrees/arkiv-agent-sorbet-size (created by the orchestrator from main); push this branch only

## Inputs
- Owner's words (A50): "I need a way for this to NOT take 31 GB on my local copy. Do another spike to investigate options."
- `docs/sorbet-spike.md` (your first spike: genesis sizing, options 1–3), PLAN.md of this mission.
- How the catalogue, history, financials and Ask use the local index: `packages/catalogue`, `packages/db` (Prisma schema), `packages/indexer`, `packages/ask`.

## Milestones
- [ ] What the 31.5 GB is made of (per table/column/index), measured on a small real sample rather than extrapolated
- [ ] Options, each with local size, import time, and what still works (catalogue, history, financials, Ask): e.g. aggregates/sketches instead of rows, sampling, attribute subset, compact encoding, live reads from the node, a separate/remote store, on-demand partitions; add others you find
- [ ] Measure the two or three most promising on a real sample (scratch DATABASE_URL)
- [ ] Write-up `docs/sorbet-size-spike.md`: a recommendation with a size target well under 31 GB, trade-offs for the owner, and the changed task list for this mission

## Acceptance criteria
- [ ] No production code changes (docs, `scripts/spike/`, feedback log only); gate green
- [ ] No new dependencies (never axe-core); propose any you'd need instead of adding them
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DB only, deleted after
- [ ] Never run `playwright install`

## Progress log

## Handoff

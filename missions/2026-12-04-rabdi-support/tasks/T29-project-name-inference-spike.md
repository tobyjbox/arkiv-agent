# T29 — Spike: Project Name Inferred, inference rules (A23)

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip; starts after T26)
- **Workspace:** branch spike/name-inference, worktree ~/dev/worktrees/arkiv-agent-name-inference (from main; never push). Prototype code allowed in the branch; it is not merged as-is.

## Inputs
- Owner (A23, missions/_inbox/20261205T111726Z-project-name-inferred.md): for projects with no human-readable name, infer one from their data; use it throughout the app as "Project Name Inferred"
- Where unnamed projects come from: catalogue groups unlabelled writers by creator wallet (shown as 0x532c…b047); most Rabdi projects are like this (T22 spike)
- Signals to try: dataset name prefixes (axis.*, bid3.*, lookout.v0.*), `project`/`app`-like attribute values, schema or kind names, content-type and payload keys, shared prefixes across a wallet's datasets; T22's hand matches as ground truth
- Related code: catalogue grouping (packages/catalogue), decode `assembleDecode`, `ARCHETYPES` (packages/decode/src/purpose.ts), map-search

## Milestones
- [ ] Count unnamed projects per network and show 20 sample vocabularies
- [ ] Design the inference rules (ordered signals, normalisation e.g. "lookout.v0.alert" → "Lookout", confidence, and when to give up and keep the wallet); prototype and run on both indexes
- [ ] Evaluate: coverage (share of unnamed projects that get a name), precision against T22's matches plus a hand-checked sample of 40, collisions (two wallets, same inferred name: merge or disambiguate?)
- [ ] Propose the data contract (where the name is computed and stored, field names e.g. `inferredName`, `inferredFrom`, `confidence`), and every place in the app that would use it; build rows split by size
- [ ] Handoff

## Acceptance criteria
- [ ] Numbers per network; examples of good, wrong and refused names
- [ ] Inferred names are never presented as real labels in the proposal; align marking with T30
- [ ] No new dependencies proposed without saying so plainly (owner OK needed; never axe-core, A15)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

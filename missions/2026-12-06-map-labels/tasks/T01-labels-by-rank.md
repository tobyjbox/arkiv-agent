# T01 — Decode map: name the largest shown planets, not a fixed 700-record cut-off (A47)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/map-labels-by-rank, worktree ~/dev/worktrees/arkiv-agent-map-labels-by-rank (from main when claimed; never push)

## Inputs
- Owner (A47): filtering the colour key to Finance shows 16 planets and no names; names appear only on hover.
- Cause: `LABEL_MIN_LIVE = 700` in `components/decode/graph-3d.tsx` (`lookOf`, label line). Finance projects are all under 700 live records.

## Milestones
- [ ] Replace the fixed cut-off with a rank: name the `LABEL_MAX` (about 30; pick and justify) largest hubs among those currently shown (after the colour key filter, in both colour modes); the selected hub always keeps its name. Ties broken stably (e.g. by id) so names don't flicker
- [ ] Recompute when the shown set changes (colour key toggles, Hide all/Show all, colour mode, intro steps, new facts) through the existing restyle path; no node rebuilds
- [ ] Full Rabdi map: the named set is about today's (list both in the handoff); Finance only: every shown planet named; screenshot both
- [ ] Unit test for the ranking (pure function); e2e or browser check of the Finance-only case; the Guide text, if it describes when names show, updated
- [ ] Frame rate: 4x CPU idle and drag on the full Rabdi map vs main (T13's method), within noise
- [ ] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place

## Progress log

## Handoff

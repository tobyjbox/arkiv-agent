# T01 — Decode map: name the largest shown planets, not a fixed 700-record cut-off (A47)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/map-labels-by-rank, worktree ~/dev/worktrees/arkiv-agent-map-labels-by-rank (from main when claimed; never push)

## Inputs
- Owner (A47): filtering the colour key to Finance shows 16 planets and no names; names appear only on hover.
- Cause: `LABEL_MIN_LIVE = 700` in `components/decode/graph-3d.tsx` (`lookOf`, label line). Finance projects are all under 700 live records.

## Milestones
- [x] Replace the fixed cut-off with a rank: name the `LABEL_MAX` (about 30; pick and justify) largest hubs among those currently shown (after the colour key filter, in both colour modes); the selected hub always keeps its name. Ties broken stably (e.g. by id) so names don't flicker
- [x] Recompute when the shown set changes (colour key toggles, Hide all/Show all, colour mode, intro steps, new facts) through the existing restyle path; no node rebuilds
- [x] Full Rabdi map: the named set is about today's (list both in the handoff); Finance only: every shown planet named; screenshot both
- [x] Unit test for the ranking (pure function); e2e or browser check of the Finance-only case; the Guide text, if it describes when names show, updated
- [x] Frame rate: 4x CPU idle and drag on the full Rabdi map vs main (T13's method), within noise
- [x] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place

## Progress log
- 2026-12-06T21:52Z claimed (coder_claude-code_opus-5.5-med).
- 2026-12-06T22:25Z implementation 3b99d2d; gate green apart from the 2 known e2e baseline failures.
- 2026-12-06T22:03Z review 6/6: candidate 1e7e09a, board 3d73d44.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 3d73d44). Result: queued, watcher live, message 32D1DF30; pickup via the board.

## Handoff

**What changed** (branch feat/map-labels-by-rank, commit 3b99d2d)
- `apps/arkiv-agent/lib/hub-labels.ts` (new): `namedHubs(shown, max)` returns the `max` largest hubs by live records among the nodes shown, ties broken by id. 4 unit tests in `lib/hub-labels.test.ts`.
- `components/decode/graph-3d.tsx`: `LABEL_MIN_LIVE = 700` is replaced by `LABEL_MAX = 30`. `indexNodes` computes the named set whenever the shown set changes (colour key, Hide all / Show all, colour mode, intro steps, new facts), and `lookOf` reads it. The selected hub always keeps its name. It goes through the existing restyle path, with no node rebuilds. The map element carries `data-hub-labels` (how many hubs have a name), for tests.
- `components/decode/map-guide.tsx`: the projects entry says the 30 largest projects on show carry their name, so hiding colours names smaller ones.
- `e2e/hub-labels.e2e.ts` (new): on the full map, names = min(30, projects shown); then, for each colour alone (Hide all, then that colour), the same holds.

**Why 30:** it is the owner's figure, and on today's Rabdi map it names every planet in every single-colour view of 30 or fewer projects:
- Purpose: Finance 16, Marketplace 23, Identity 10, Game 5, Telemetry 5, Registry 3, Health 1.
- Privacy flags: Several kinds 19.
- Larger groups (Files 34, Social 53, Agents 54, one kind of personal data 55, No flags 543) get their 30 largest.

**Full Rabdi map, named set** (617 projects shown):
- Main (700+ live records), 14: ≈ Dhaniverse, ≈ AXIS, ≈ Varada, ≈ Selfnode, 0x62…dcf4, ≈ Chainkiv, ≈ Conduence, kizashi, ≈ Perpetua, ≈ Upgrade, ≈ Hydra, ≈ Canton Venues, ≈ Dheet, ≈ Ira.
- This branch, 30: all 14 above, plus ≈ Strike 611, remix 554, ≈ Settle 431, vyomanaut-demo 405, ≈ Gtmmaxing 401, ≈ Trenches 347, ≈ BlackBox 328, ≈ Whitepay 295, ghostwitness 281, ≈ Paperseal 258, ≈ Blast Radius 236, ≈ Battle Arena 218, 0x6b…7846 216, 0x7b…cc53 208, ≈ Fairtown 187, 0x6b…5c55 166. The cut falls at 166 live records (the next is 162).
- Finance only: 16 of 16 named (main: 0).
- Screenshots: taken in the browser pane at 1440x900, full screen with the pane hidden. They are kept outside the repo (session scratchpad). Full map: names are readable, with some overlap at the dense centre. Finance only: every planet named.

**Frame rate** (T13's script, Rabdi, 4x CPU, alternating runs, branch / main; raw data in `docs/perf/map-labels-t01-2026-12-06.jsonl`):

| Window | Branch, fps | Main, fps |
|---|---|---|
| Idle | 59.8, 59.9 | 59.7, 59.8 |
| Drag | 59.7, 59.8 | 59.7, 59.5 |
| Zoom | 59.8, 59.7 | 59.5, 59.6 |
| Select | 17.8, 15.3 | 16.6, 17.2 |

Draw calls are about 978 a frame on the branch against 954 on main, one more draw per extra label. Within noise.

**Gate:**
- unit 909 (92 files), typecheck, build, and `pnpm deps:audit` ("No known vulnerabilities found") all green.
- E2e full run: 70 passed, 2 failed. Both failures are the known baseline: `price-chart.e2e.ts:30` and `decode.e2e.ts:52`. The new `hub-labels.e2e.ts` passes.
- No new dependencies. The live indexes and :3140 were not touched; testing used `sqlite3 .backup` copies.

**Deviation, flagged:** the full map now names 30 hubs, not about today's 14. Every one of today's 14 is still named, plus the next 16 by size. Keeping it near today's 14 would need N of about 16, which still names all of Finance but fewer planets in the larger single-colour views. Changing it is one constant (`LABEL_MAX`), if the owner wants the full map quieter.

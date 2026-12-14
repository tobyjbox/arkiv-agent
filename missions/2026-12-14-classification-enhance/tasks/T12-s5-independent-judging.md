# T12: S5 independent judging (blind)

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T09
- **Workspace:** branch test/classification-judging, worktree ~/dev/worktrees/arkiv-agent-classification-judging (from main); push this branch only

## Inputs
- missions/2026-12-14-classification-enhance/judging-guide.md (coder2's guide; use it as is, note any disagreement).
- Do NOT read bench outputs, eval sets, fresh40/blind45/blind3 judgements or the live map's categories before judging.

## Milestones
- [x] Draw 60 projects (40 Rabdi, 20 Tiramisu) by a seeded hash you choose and record, excluding handles in fresh40, blind45, blind3 and both eval sets. Judge each from its evidence only (dataset names, field names, value words, payload keys; use the bench's evidence view or a read-only query on a snapshot copy, never the live categories), record expected category (+ acceptable) and why; commit the judgements BEFORE looking at outputs
- [x] Then compare with the live classification: wrong / acceptable / right per network, weak/moderate/strong split, list each wrong one with its evidence. This is the independent accuracy number for the write-up

## Acceptance criteria
- [x] Judgements committed before outputs are seen (commit order shows it); data/ read-only (snapshot copies only); no new deps; no wallet addresses or free text in files (use hashed handles as the bench does)

## Progress log
- 2026-12-14T16:12:53Z QA2: drew 60 (seed classification-enhance/t12-qa2/2026-12-14; pools rabdi 249, tiramisu 88 former-Unclear) with blind-sample.ts on read-only snapshots; judged from evidence only; committed bench/t12-judgements.json before any output was seen.
- 2026-12-14T16:13:51Z QA2: compared with decodeAggregates() from main dd3b76c on the same snapshots: 31/60 right or acceptable (Rabdi 18/40, Tiramisu 13/20), 29 wrong; all labels weak. Results in bench/t12-results.md.

## Handoff
- **Result:** 21 right, 10 acceptable, 29 wrong of 60 (52% right+acceptable; Rabdi 45%, Tiramisu 65%). All 51 labelled answers are weak; 9 left Unclear, 7 of them wrongly.
- **Main defects:** `files` given to id-only, name-only or uncorroborated opaque projects (11 wrong); clear purpose words still left Unclear (7); hackathon submissions read as `game` (3). Full list with evidence in `bench/t12-results.md`.
- **Order:** judgements commit 6a908ab precedes the comparison commit on test/classification-judging.
- **Caveat:** outputs came from main dd3b76c code on snapshots (16:11Z), not from the :3101 server; re-run if :3101 runs another build. Pool is former-Unclear projects only (blind-sample.ts), as the guide's `baseline: unclear` implies.
- **Hygiene:** data/ read via sqlite `.backup` mode=ro only; no deps added. An accidental `npx tsx` fetched tsx into the npx cache (outside the repo), nothing installed in the repo.


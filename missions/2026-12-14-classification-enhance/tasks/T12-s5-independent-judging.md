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
- [ ] Then compare with the live classification: wrong / acceptable / right per network, weak/moderate/strong split, list each wrong one with its evidence. This is the independent accuracy number for the write-up

## Acceptance criteria
- [ ] Judgements committed before outputs are seen (commit order shows it); data/ read-only (snapshot copies only); no new deps; no wallet addresses or free text in files (use hashed handles as the bench does)

## Progress log
- 2026-12-14T16:12:53Z QA2: drew 60 (seed classification-enhance/t12-qa2/2026-12-14; pools rabdi 249, tiramisu 88 former-Unclear) with blind-sample.ts on read-only snapshots; judged from evidence only; committed bench/t12-judgements.json before any output was seen.

## Handoff

# T15: fresh blind check of the T14 classifier

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T14 (accepted 4e8906f on feat/classification-patterns, unmerged)
- **Workspace:** branch test/classification-blind4 from origin/feat/classification-patterns, worktree ~/dev/worktrees/arkiv-agent-classification-blind4; push this branch only. Never pnpm install there; copy link dirs per T11's worktree note (`cp -RP` per-package node_modules, copy packages/db/src/generated) so the bench runs T14's code, not main's

## Milestones
- [ ] Draw 60 projects (40 Rabdi, 20 Tiramisu) by a seeded hash you choose and record, from ALL projects (not only former-Unclear), excluding handles in fresh40, blind45, blind3, t12-judgements and both eval sets. Judge each from evidence only using judging-guide.md; commit judgements BEFORE seeing any output
- [ ] Then run T14's classifier on read-only snapshot copies and compare: right/acceptable/wrong per network, by strength, Unclear count in the sample, each wrong one with evidence

## Blindness
Before judgements are committed, do not read: the live map or panel, bench/*.md or *.json results, any eval/blind/t12 sets, other sessions' notes.

## Acceptance criteria
- [ ] Commit order shows judgements before outputs; data/ read-only (snapshot copies); no new deps; hashed handles only, no wallet addresses or free text

## Progress log

## Handoff

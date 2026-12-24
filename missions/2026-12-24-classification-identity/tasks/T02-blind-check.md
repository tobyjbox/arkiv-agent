# T02: fresh blind check of T01

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch test/classification-blind6 from origin/feat/classification-identity, worktree ~/dev/worktrees/arkiv-agent-classification-blind6; push this branch only (board row edits on this branch too). Never pnpm install there; set up per-package node_modules with cp -RP of the main checkout link dirs and copy packages/db/src/generated, so the bench runs T01 code. Main's classifier (version 5) for the comparison is commit 0716d80

## Milestones
- [ ] Whole-map sample: 60 projects (40 Rabdi, 20 Tiramisu) by a recorded seeded hash, excluding every handle in all earlier sets (fresh40, blind45, blind3, t12, t15, eval sets, t02 of the follow-ups mission)
- [ ] Targeted sample: every project whose answer differs between main and T01 to or from identity and that no earlier set has judged (about 15), drawn by a script that prints only a count. Mix them into the 60 in hash order, so you can't tell which they are; the script writes the sample membership and the answers to a file you open only after judging
- [ ] Judge all from evidence only (judging-guide.md); commit judgements BEFORE outputs. Then compare T01 and main on the same read-only snapshot copies; report the two samples separately, each wrong one with evidence

## Blindness
Before the judgements are committed, do not read: this branch's bench/identity.md, T01's task file or handoff, context*.ts, purpose.ts, any bench results or judged sets (except by script, to collect handles to exclude), the live map, or other sessions' notes. For category names use judging-guide.md only.

## Acceptance criteria
- [ ] Commit order shows judgements first; data/ read-only; no new deps; hashed handles only; no person names or free text in tracked files

## Progress log

## Handoff

# T02: fresh blind check of T01

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** created by the orchestrator at release (branch from T01's candidate)

## Milestones
- [ ] Whole-map sample: 60 projects (40 Rabdi, 20 Tiramisu) by a recorded seeded hash, excluding every handle in all earlier sets (fresh40, blind45, blind3, t12, t15, eval sets, t02 of the follow-ups mission)
- [ ] Targeted sample: up to 20 projects whose answer differs between main and T01 to or from identity, drawn by script and mixed in without showing which they are or either answer
- [ ] Judge all from evidence only (judging-guide.md); commit judgements BEFORE outputs. Then compare T01 and main on the same read-only snapshot copies; report the two samples separately, each wrong one with evidence

## Acceptance criteria
- [ ] Commit order shows judgements first; data/ read-only; no new deps; hashed handles only; no person names or free text in tracked files

## Progress log

## Handoff

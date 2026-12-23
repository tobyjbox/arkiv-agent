# T02: fresh blind check of T01

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** created by the orchestrator at release (branch from T01's candidate)

## Milestones
- [ ] 60 projects (40 Rabdi, 20 Tiramisu) from all projects by a recorded seeded hash, excluding every handle in the parent mission's sets (fresh40, blind45, blind3, t12, t15, eval sets); judge from evidence only (judging-guide.md); commit judgements BEFORE outputs
- [ ] Compare with T01's classifier on read-only snapshot copies: right/acceptable/wrong per network and strength; each wrong one with evidence

## Acceptance criteria
- [ ] Commit order shows judgements first; data/ read-only; no new deps; hashed handles only; no person names or free text in tracked files

## Progress log
- 2026-12-23T14:24:16Z Drew 60 (40 Rabdi of 618 projects, 20 Tiramisu of 159) and committed judgements in bench/t02-judgements.json before producing outputs.

## Handoff

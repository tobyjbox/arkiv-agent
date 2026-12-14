# PLAN — 2026-12-14-domain-unclear

## Scope
Show an "Unclear" group in the Decode picker's By domain view, holding the projects whose purpose couldn't be read from their data.

## Decisions (orchestrator)
- Unclear is the last group, whatever its size (it is not a domain; the real domains keep "biggest first").
- It behaves like the other groups: preview rows, Show all, fold, Expand all/Fold all, count on the right. Rows open the project as usual.
- Update the By domain intro copy to say the Unclear group comes last.
- Grand total: a final "Total" row under the last group, count right-aligned like the group counts, equal to the sum of all group counts including Unclear (the number of projects on the map). Not a button; visually separated (top border).
- List and By writer views unchanged.

## Non-goals
Changing how purpose is decoded; list or writer views; data/ or indexers.

## Tasks
- T01 (coder, fast): implement; unit tests for groupByDomain (Unclear last), e2e for the By domain view (Unclear group present, last, opens a project); check on Rabdi, Tiramisu and Sorbet.

Orchestrator: merge, deploy :3101 (app restart only), smoke.

## Done criteria
Unclear group visible last and a grand total under it in By domain on all three networks; gate green (unit, typecheck, build, e2e on :3101); deployed on :3101.

Approval: owner request in chat (2026-12-14T13:36:27Z, A56); scope decisions by the orchestrator under "outcome, not details".

## Amendments
- 2026-12-14T13:36:41Z Owner added a grand total ("and we should also show a gran total"); added to T01.

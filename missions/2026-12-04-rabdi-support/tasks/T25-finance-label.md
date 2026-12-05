# T25 — Rename the finance domain label to "Finance" (A26)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T24 (merged)
- **Workspace:** branch fix/finance-label, worktree ~/dev/worktrees/arkiv-agent-finance-label (from main; never push)

## Inputs
- Owner (A26): the finance domain's label is "Finance" (not "Finance and lending", not "Finance and trading")
- Code: `ARCHETYPES.finance.label` in packages/decode/src/purpose.ts:12; the id `finance` stays

## Milestones
- [x] Change the label; check the decode UI (project panel, group-by-domain, 3D map legend) shows "Finance"
- [x] Gate green; handoff

## Acceptance criteria
- [x] A unit test asserts `archetypeLabel("finance")` is "Finance"
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T14:01:05Z M1, M2 done (0443ad0). Label changed, unit test added; checked in the built app on Tiramisu. Vitest 776/776, typecheck, build green; full e2e 53/53. No Arkiv friction found.

## Handoff
**What changed** (branch fix/finance-label, from main a1e836e): `packages/decode/src/purpose.ts` `ARCHETYPES.finance.label` "Finance and lending" → "Finance". The id `finance`, the word list and the colour are unchanged. Test: `archetypeLabel("finance")` is "Finance" (packages/decode/test/decode.test.ts).

**Where it shows:** every UI place reads the label from the id at render time (`ARCHETYPE_LABEL` / `archetypeLabel`), so no stored data needs a rebuild for the name. Checked in the built app on :3139, /decode?network=tiramisu, with a local index whose decode was re-stored (`pnpm aggregates --network tiramisu`) so T24's canton-venues counts as finance:
- the picker list: "canton-venues · Finance";
- By domain: a "Finance" heading with 2 projects;
- the map's colour key: "Finance";
- the project pane: "Appears to be: Finance".
"Finance and lending" appears nowhere on the page.

**Gates:** vitest 776/776, typecheck and build green, full e2e 53/53. No new dependencies.

**Note:** this branch was cut before the T25 row and task file reached main, so the claim commit adds this row and this task file copies main's version before ticking it.

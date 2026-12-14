# T01: By domain picker: show the Unclear group and a grand total

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/domain-unclear, worktree ~/dev/worktrees/arkiv-agent-domain-unclear (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-14-domain-unclear/PLAN.md` (Decisions + T01). BRIEF has the owner's words.
- Code: `apps/arkiv-agent/components/decode/project-panel.tsx` (Overview, ~line 68 filter, ~line 98 copy, ~line 110 domain groups); `apps/arkiv-agent/lib/project-groups.ts` (groupByDomain skips "unclear").
- Note: `decoded` also feeds the List view and writerScope; keep those unchanged.

## Milestones
- [x] Unclear group in By domain: last, same behaviour as other groups (preview, Show all, fold, Expand all), count shown; intro copy updated
- [x] Grand total row under the last group: "Total" with the sum of all group counts incl. Unclear (PLAN Decisions)
- [x] Unit tests (groupByDomain: Unclear last regardless of size) and e2e (group present and last, a row opens its project; total equals the sum of group counts); checked on Rabdi, Tiramisu, Sorbet

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and e2e against :3101 (E2E_REUSE_SERVER=1) for the touched specs
- [ ] List and By writer views unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-14T13:36:57Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-domain-unclear
- 2026-12-14T13:43:35Z done: candidate 101db12 on feat/domain-unclear (pushed). Gate green; e2e on a :3102 preview of the branch (scratch index copies). Preview stopped.
- 2026-12-14T13:43:35Z NOTIFY review -> orchestrator via ak-nudge: recorded as pending, no watcher running (status read: pending 1); not resent

## Handoff

- **Candidate:** `101db12` on `feat/domain-unclear` (from main), pushed.
- **What changed:**
  - `lib/project-groups.ts`: `groupByDomain` keeps "unclear" projects as one group, sorted last whatever its size; real domains keep biggest first.
  - `components/decode/project-panel.tsx`: By domain groups every project (`projects`, not `decoded`), so Unclear behaves like any group (preview 4, Show all, fold, Collapse/Expand all, count). A "Total" row (`data-testid="picker-domains-total"`) follows the last group: top border, count right-aligned and tabular like the group counts, not a button; screen readers hear "Total, 164 projects". Intro copy: "Projects by domain, the biggest domain first. Unclear comes last: projects whose purpose couldn't be read from their data."
  - List and By writer still use `decoded` (unchanged).
- **Tests:** unit test for Unclear last regardless of size (replaces "leaves out unclear"); new e2e "By domain ends with the Unclear group and a Total that sums the group counts" (copy, Unclear only last, accessible name, a row opens its project, Total = sum of group counts).
- **Gate:** typecheck clean; unit 108 files / 1004 tests pass; build ok. e2e (`project-picker` + `name-inferred-decode`) on a :3102 preview of this branch using scratch copies of the three indexes: Tiramisu 9/9, Rabdi 9/9, Sorbet: new test passes.
- **Checked in browser (:3102):** Tiramisu 11 domains + Unclear 118, Total 164 (= the map's count with Unlabelled wallets shown; 129 with them hidden, as the map hides unlinked wallets by default). Rabdi 9 domains + Unclear 421, Total 617. Sorbet: 1 project, no unclear ones, so no Unclear group; Total 1.
- **Pre-existing, not from this change:** on Sorbet, 6 older `project-picker` tests fail on main (:3101) too: they assume more than one domain group and writer groups, and Sorbet has one project. Worth a follow-up to skip or adapt them on single-project networks.
- **For orchestrator e2e on :3101 after deploy:** run with `E2E_NETWORK=tiramisu` / `rabdi` for the full spec; on Sorbet only the new test is meaningful.
- No new deps; no Arkiv friction; indexers, :3101 and `data/` untouched (indexes read via `sqlite3 .backup` to scratch).


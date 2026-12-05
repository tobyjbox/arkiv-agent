# T35 — Project Name Inferred B4: Insights and Financials (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T33
- **Workspace:** branch feat/name-inferred-pulse, worktree ~/dev/worktrees/arkiv-agent-name-inferred-pulse (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: store `inferredName`, `inferredFrom`, `inferredConfidence` on stored project rows in pulse aggregates (packages/pulse aggregate.ts, pulse.ts; packages/projects/src/projects.ts) using the T32 function on each wallet's distinct kind values; show marked in Insights retention and project lists and Financials project rows, per design/10.

## Milestones
- [x] Stored inferred columns (migration safe on existing indexes; `pnpm aggregates --network <n>` fills them)
- [x] Insights and Financials places marked per design/10
- [x] design/10 QA checks for these places pass; gate green; handoff

## Acceptance criteria
- [ ] Insights does not wait on the catalogue build (no join at render)
- [ ] Cohort matching unchanged (wallet/label based)
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T19:14Z claimed (coder_claude-code_opus-5.5-med). Stored `inferred` on pulse project rows, event-cohort wallet members and spend rows; marked Insights table, retention list and Financials spend table via T33's lib/project-name + components/ui/project-name.
- 2026-12-05T19:20Z review 3/3: candidate 48e6ccc, board 02ba047.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 02ba047). Result: queued (watcher live), message 00BF09DF; not a delivery receipt.

## Handoff

**What changed** (branch feat/name-inferred-pulse, worktree ~/dev/worktrees/arkiv-agent-name-inferred-pulse)
- `packages/projects/src/projects.ts`: `inferredByWallet(datasets)` / `inferredNamesByWallet()`: each creator wallet (lowercase) with T32's `InferredName`; re-exports the type.
- `packages/pulse/src/aggregate.ts`, `pulse.ts`: `PulseInput.inferredOf`; `ProjectActivity.inferred` on wallet rows; event-cohort members named by one bare wallet carry `inferred`. Counts, totals, cohorts and retention are unchanged (wallet/label keyed; test compares with and without names).
- `packages/cost/src/cost.ts`: `ProjectSpend.inferred` on wallet rows.
- Storage: the stored pulse and spend aggregates are JSON; `inferred` is an optional field, so no migration. Older stored aggregates simply show wallets until the indexer (or `pnpm aggregates --network <n>`) refreshes them. Render reads only the stored aggregate: no catalogue join.
- UI: `lib/project-name.ts` gains `storedName`, `inferredOnly`, `labelsFromKeys` (real labels from stored keys, for the collision suffix); `components/ui/project-name.tsx` exports `InferredTag` and a shared `InferredLinkCell` (marked name linked to `/catalogue?project=<wallet>`, tag from sm, wallet line at sm+, plain form and wallet in `title`). Tooltip gets `whitespace-normal` (table cells are `truncate`).
- Places: design/10 row 6 Insights most active projects; row 7 retention cohort list (≈ name, tag from sm, link by wallet); row 8 Financials spend table.
- Tests: projects `inferredByWallet`; pulse aggregate (names carried, counts identical); app `lib/project-name.test.ts` stored-row cases.

**How to verify**: `pnpm aggregates --network rabdi`, then `/insights` on Rabdi: Trenches, Dhaniverse, AXIS (`· 0xe7ac…` suffix: a real `axis` label exists), Siege… show `≈ Name` + tag and a wallet line; the tag opens the evidence; links go to `/catalogue?project=<wallet>`.

**Gate**: unit 814 passed, typecheck and build green; e2e 53/56, the same 3 environment failures as main (financials calculator, price chart x2).

**Checked**: Rabdi Insights in the browser at 1280 px (tag tooltip, suffix, links) and 375 px (≈ only, no overflow). QA checks for these places: 1, 2, 3, 6 (Active/New projects still count labels only), 7, 9, 10, 13 (AXIS), 15 (unit), 17 (no new colours), 18 (Insights table at 375).

**Deviations, flagged**
1. Names come from T32's catalogue result per wallet (`project.inferred`, the same `inferProjectName` over the wallet's datasets) rather than a second inference pass over raw kind values in pulse: one source, no drift between Catalogue and Insights. Aggregation already loads the catalogue (`projectsByWallet`), so no new cost.
2. Financials spend rows not seen in the browser: neither local index has a fee model (`spend:*` is null until `pnpm fees --network <n>`), the same environment gap as the 3 known e2e failures. Covered by typecheck and the shared cell used on Insights.
3. Retention: no current cohort has a bare-wallet member with an inferred name (week cohorts are labelled projects; ETHGlobal Mumbai members are curated names), so the marked form is covered by the unit test only.
4. `lib/project-name.ts` `projectName` now takes `Pick<Attribution, "label" | "method">` plus optional `inferred` (catalogue callers unchanged in behaviour).

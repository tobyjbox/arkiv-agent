# T14: Seeded catalogue and dataset copy from QA T04 (C5, D4)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T06, T07 (merged)
- **Workspace:** branch feat/sorbet-seeded-copy, worktree ~/dev/worktrees/arkiv-agent-sorbet-seeded-copy (created by the orchestrator from main 141b8e1); push this branch only

## Inputs
- QA verdict: `missions/2026-12-10-sorbet-support/tasks/T04-sorbet-qa.md` ## Handoff; checklist `docs/sorbet-acceptance.md` (C5, D4, §6).
- File ownership: you own catalogue rows/badges, the dataset page and Insights copy. T13 (coder2, in parallel) owns packages/decode, components/decode, app/api/decode.

## Milestones
- [x] C5: seeded datasets show "Seeded at genesis" for last write in catalogue rows and dataset header, never "Quiet 43 d" or a Quiet badge (match Ask's "At genesis" / "Never")
- [x] D4: dataset page Activity on a seeded dataset says seeded records have no write events, instead of the 7-day "no writes" line
- [x] Copy: catalogue strip says "written records" for the 60/60 decoded figure; Insights retention line: check which network really has cohort data (Rabdi or Tiramisu) and fix whichever of the copy or checklist §6 is wrong
- [x] Tests for each fix

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [x] No new dependencies (never axe-core)
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [x] Never run `playwright install`

## Progress log
- 2026-12-11T09:24:43Z Claimed and done in one pass: 319d376 on feat/sorbet-seeded-copy (pushed). Checked on a :3102 preview of the branch (live Sorbet profile read-only via ARKIV_SEED_DIR, scratch copy of the Sorbet index): rows and header say "Seeded at genesis", no Quiet text on the page; Activity line as below; strip "All written records decoded 60 / 60".
- 2026-12-11T09:24:43Z NOTIFY review -> orchestrator via ak-nudge.

## Handoff
- **Candidate:** 319d376 on feat/sorbet-seeded-copy (pushed). Gate green: unit 986 (104 files), typecheck clean, build compiled.
- **C5:** `isSeededOnly(d)` (seed profile and no write after block 0, lib/record-times.ts). Catalogue row last-write cell shows "Seeded at genesis" with no Quiet badge and no live dot; dataset header badge says "Seeded at genesis" instead of Quiet/Active. A seeded dataset that also has written records keeps its normal age.
- **D4:** Activity on a seeded-only dataset: "Records seeded at genesis have no write events, so there is no activity to chart." (the 7-day line and history note are dropped there).
- **Copy:** the decode strip label, status and live announcement say "written records" on summary networks (`decodedNoun`), "records" elsewhere. Insights retention copy was right: the only event cohort is on Rabdi (packages/pulse/src/event-cohorts.json); docs/sorbet-acceptance.md §6 corrected from Tiramisu to Rabdi.
- **Tests:** lib/record-times.test.ts (isSeededOnly, activityText), lib/decode-progress.test.ts (decodedNoun, announcement).
- **Not changed:** the catalogue Freshness filter still puts seeded-only datasets under "Quiet over a week"; say if QA wants a "Seeded" bucket. Rabdi/Tiramisu pages not opened (no index in the preview); their paths only change when a dataset has `seeded`.
- **Arkiv feedback:** none new.


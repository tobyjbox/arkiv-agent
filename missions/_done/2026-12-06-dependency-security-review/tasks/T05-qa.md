# T05 — QA regression after upgrades and policy

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T03, T04
- **Workspace:** read-only review of main after both merge

## Milestones
- [x] Both networks, every page (Catalogue, Insights, Financials, Ask, Decode), against the pre-mission main
- [x] Indexer smoke on both networks (start, tail, aggregates)
- [x] Full e2e with the repo config (installed Chrome); each failure labelled environment or code

## Acceptance criteria (all tasks)
- [x] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`

## Progress log
- 2026-12-06T17:22:57Z All 3 milestones done. Post = main 223a537, pre = c875af4 (before the mission), each in its own detached worktree with its own sqlite3 .backup copies of the QA indexes (never the live ones or :3140). Frozen-lockfile installs and builds pass in both; unit tests 877/877 post, 874/874 pre.

## Handoff
**No regression from the T03 upgrades or the T04 policy; one owner item.**
- **Pages (M1):** every page on both networks (Catalogue, a dataset page, Insights, Financials, Ask, Decode) returns 200 with the same titles on post and pre. Text differences trace to T07 (Decode explainer) and T12 (Hide all / Show all on the map key), plus streaming order and cold first loads; the browser shows identical dataset pages with no console errors. API JSON is identical pre vs post (glm-history differs only in its `at` timestamp).
- **Owner item (already noted in T03's c0cf155):** API responses now go out uncompressed. Rabdi `/api/catalogue` is 2.06 MB vs 203 KB gzipped before (about 10x); Tiramisu 431 KB vs 47 KB; dataset JSON about 4x. Vercel's edge normally compresses JSON, so production impact should be small; self-hosted and local runs pay it in full. Needs a decision: accept, or compress in the route.
- **Indexer (M2):** `pnpm index --network both --watch` on post: Tiramisu caught up and tailed about 2 blocks behind head; Rabdi walked about 39,000 blocks of catch-up in 4 min; 0 errors, 0 HTTP 429s, 0 undecodable. `index:verify`: Tiramisu difference 0 (28,748 = chain); Rabdi 4% while 7,209 blocks behind, inside the expected lag. The indexer refuses to migrate while the app holds the DB, as designed (my setup slip; rerun with the server stopped).
- **e2e (M3), repo config, installed Chrome:** post 68 passed, 2 failed; pre 63 passed, 2 failed, 2 skipped. Same two failures on both: price-chart.e2e.ts:30 = environment (expects fixture prices $0.1000–$0.1040 and Sept/Oct dates; the server served live GLM history); decode.e2e.ts:52 = code, pre-existing (locator `#main [aria-live=polite]` matches two regions, strict mode). Neither is caused by this mission.
- No dependency added, no `playwright install`, no Arkiv friction found (no new F entry).
- Seen in passing, not mine: the main clone has an uncommitted `sharp: set this to true or false` line in pnpm-workspace.yaml (pnpm's strictDepBuilds prompt after an install there). Left untouched.

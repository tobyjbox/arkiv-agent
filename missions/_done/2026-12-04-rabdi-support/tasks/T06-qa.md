# T06 — QA: both networks, Tiramisu regression

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T05
- **Workspace:** read-only review of main after T05 merges (port 3125)

## Milestones
- [x] Tiramisu regression against the pre-mission main: every page and Ask examples
- [x] Rabdi: every page per the gate decision; gaps labelled, nothing broken; rate-limit behaviour
- [x] Switcher per T02 checks, 375 px, keyboard; findings as a list for the Orchestrator
- [x] Full e2e run (all suites, incl. T05's) with the repo config (installed Google Chrome, sandbox on; do not run `playwright install`) against a live Tiramisu index with fees; each failure labelled environment or code (carried from T13 M3, orchestrator)

## Acceptance criteria
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] Findings filed in Handoff with reproduction steps; no code changes
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T08:22:27Z M1 done: pre-mission main (c3b07d6~1) on :3124 vs main on :3125 ?network=tiramisu, same index snapshot synced. Catalogue: 466 rows, ids and last-write blocks identical; age text gaps come from the two servers' different sync times (writeAgeSeconds unchanged). Insights, Financials, Decode, Ask: only intended network wording, theme control and footer. All 5 Ask examples give identical queries.
- 2026-12-05T08:24:35Z M3 partial: design/08 checks 1, 2, 4, 6, 7 (except focus), 8, 11 pass; 9 hit area passes. Findings so far: Q1 aggregates CLI ignores --network; Q2 UI command hints lack --network; Q3 focus not kept on the chip after a switch; Q4 menu overflows at 375 px; Q5 menu says Live for a stale index. Waiting on the Rabdi backfill (~6%) for the Rabdi page checks and e2e.
- 2026-12-05T10:58:56Z M2, M3 done after the Rabdi backfill (1889 datasets). Fault injection on local ports with env overrides: index missing, unreachable RPC, local 429 stub. New findings Q6-Q9 (Ask copy, page size 50 not 100, 429 wait hard-coded at 20 s with Retry enabled at once, unreachable shown as 'Arkiv returned an error'). No key or RPC URL in UI, console or logs. M4 e2e running.
- 2026-12-05T11:01:13Z M4 done: full e2e 46/46 passed (1.0 min) in real Chrome per the committed playwright.config.ts. Check 14 passes after sampling Rabdi fees.
- 2026-12-05T11:01:18Z notify intent: key 2026-12-04-rabdi-support:T06@f367c5025dd4edeecbf637fd696f2dafe3a9838e:review, to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge (mission notify=nudge).

## Handoff
- **Outcome:** review. 4/4 milestones. No code changes. Local branch review/qa-both, never pushed. 7 findings for coder rows (Q1, Q3, Q4, Q8 medium; Q2, Q7, Q9 low) plus 2 trivial (Q5, Q6).
- **Environment:** worktree on main 81fe987, `pnpm build` green. Tiramisu index is a `sqlite3 .backup` copy of the orchestrator run worktree's DB, synced to block 2,804,322, with 1350 sampled fees. Rabdi backfilled from block 0 (`pnpm index --network both`, 1889 datasets, 1350 fees). Pre-mission main = c3b07d6~1, served on :3124 from its own synced DB copy.
- **M4 environment note:** this Mac has no bundled Playwright browser, and the kit forbids `playwright install` without owner approval. The committed config already uses real Chrome (`channel: "chrome"`, sandbox on), and the suite ran unmodified: **46 passed, 0 failed, 0 flaky**, including decode.e2e.ts:52 (T13). Nothing to label as environment or code.
- **M1 Tiramisu regression: pass.** Rendered text diffed page by page (pre :3124 vs main :3125 `?network=tiramisu`). Catalogue: 466 rows, ids and last-write blocks identical; "N d ago" gaps come from the two servers' different sync times (`writeAgeSeconds` unchanged). Insights, Financials, Decode, Ask: only intended changes (title suffix, picker, theme control, footer, copy naming the network). All 5 Ask examples compile to identical queries.
- **design/08 checks:** pass: 1, 2, 4, 6, 8, 10 (a switch is a full navigation, so no stale numbers), 11, 12, 13, 14, 15, 16, 19, 22; 7 passes except Q3; 9 passes except Q4 (chip hit area 46 px via ::before; no page overflow); 17 passes except Q7; 20 see Q8; 21 see Q9 (no URL or key in UI, console or any server/indexer/fees log); 18 catalogue partial state shown ("No datasets found yet · history 3% loaded"); the Insights partial banner wasn't observable with a one-off sync (see Q1).

### Findings (reproduction)
- **Q1 (medium) `pnpm aggregates` ignores `--network`.** `packages/indexer/src/aggregates-cli.ts` calls `storeAggregates(openSqlite())` with the default DB. Repro: with Rabdi partly indexed, `pnpm aggregates --network rabdi` prints "stored ... for block 2804322" (Tiramisu's head). Rabdi Insights' empty state (`components/ui/results-pending.tsx`) tells users to run exactly that. Fix: use `cliNetwork()` + `setDefaultNetwork` like fees.ts/verify.ts.
- **Q2 (low) UI command hints omit `--network`, and the CLIs default to Rabdi.** results-pending.tsx (`pnpm index --watch`, `pnpm aggregates`), sync-indicator.tsx:25, decode-progress.tsx:72, insights/page.tsx:92 (`pnpm fees`), catalogue/page.tsx:27 (`pnpm index`). On a Tiramisu page each runs against Rabdi. Fix: add `--network tiramisu` when not on the default network (index-not-built.tsx already does).
- **Q3 (medium) Focus not kept on the chip after a switch** (design/08 l.79). Repro: /financials, focus the chip, Enter, ↓, Enter; after the load `document.activeElement` is BODY. Same on /catalogue Tiramisu→Rabdi. network.e2e.ts:41 doesn't assert this.
- **Q4 (medium) Network menu overflows at 375 px** (check 9; l.45 width `calc(100vw − 32px)`). Repro: 375×812, /catalogue?network=tiramisu, open the chip: `[role=menu]` left 129, width 320, right 449 > 375. network.e2e.ts:85 doesn't open the menu.
- **Q5 (low) Menu says Tiramisu "Live · block N" while the sync indicator on the same page says "index not updating"** (index from a one-off sync, no --watch).
- **Q6 (trivial) "Interpreted as 1 conditions."** Repro: Rabdi /ask "supercall calls with asset not cirBTC".
- **Q7 (low) Rabdi Ask pages in 50s, not 100s** (design/08 l.192, check 17). Repro: Rabdi /ask "vyomanaut-demo audit batches" → "Showing first 50, more available"; Load more → 100. Plan default limit 50; run-rabdi.ts caps at 100. The second page took 9.7 s vs 0.4 s for the first.
- **Q8 (medium) 429 handling in Ask** (check 20). Repro: `ARKIV_RABDI_RPC_URL=http://127.0.0.1:<port>` pointing at a stub that returns 429 with `Retry-After: 7`; run an Ask. UI: "Rabdi's public endpoint is rate limiting requests. Try again in 20 s." (hard-coded in packages/ask/src/run-rabdi.ts:5): ignores Retry-After, says "public" even with a key, no countdown, and Retry is enabled at once (spec: unlocks after the wait).
- **Q9 (low) Unreachable endpoint copy** (check 21). Repro: `ARKIV_RABDI_RPC_URL=http://127.0.0.1:9`, run an Ask: "The query failed. Arkiv returned an error: fetch failed" instead of "Can't reach Rabdi · Retry". Sync-indicator part untested (needs a running indexer against the dead URL).
- **Arkiv feedback:** nothing new for arkiv/arkiv-feedback.md. These are all app issues; F07 (T08) already covers the access-key limits.
- **Next owner:** Orchestrator: adjudicate, and open coder rows for Q1–Q4, Q7–Q9 (Q5/Q6 optional).


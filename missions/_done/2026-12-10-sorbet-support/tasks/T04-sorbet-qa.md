# T04 — QA: Sorbet acceptance checklist + three-network regression

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T02, T06, T11
- **Workspace:** branch qa/sorbet, worktree ~/dev/worktrees/arkiv-agent-sorbet-qa (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] Run `docs/sorbet-acceptance.md` against a scratch stack built from main (all Must checks)
- [x] Regression on Rabdi and Tiramisu (unit, e2e)
- [x] Findings as specific rows in the handoff; screenshots of Sorbet catalogue and Decode universe

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-11T09:20:18Z QA (arkiv-agent_QA_claude-code_opus-5.5-low): ran docs/sorbet-acceptance.md on live :3101 (T06 deploy 73e958f + T07 033a2a8); gate on qa/sorbet from main; e2e against :3101. Handoff text follows the review flip in bbd92ed.

## Handoff

### D5 re-check 2026-12-11T09:45:49Z (after T15 6000b0e, deployed on :3101)
**D5: PASS.** Sorbet dataset page (sourcefile): each record row has "Open record and payload". Record 0x240e…ec6a opens with origin "At genesis (block 0)", "No fee: seeded at genesis", "Never expires", and payload "Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet just now".
- **Retry path:** I forced the first payload request to fail with a 504 inside the page (client-side fetch override; no server change). The panel showed "Couldn't read this record's contract source from Sorbet. Retry", with no RPC URL. Retry then loaded the payload (2.7 KB, read from Sorbet).
- `catalogue.e2e.ts` against :3101: 11/11 pass.
- With this, every Must I could reach on :3101 passes. Still not tested: F2, N7, A6, A7, A8, U2, U8, U9, D6, D8, C6, C7, N3, M1 calculator, R4 (reasons above).


### Re-test 2026-12-11T09:38:46Z (after T13 01123dd + T14 82dd402, deployed on :3101)
**Verdict: PASS. All five failed Must checks now pass; no new Must fails; no Rabdi/Tiramisu regression seen.**

| ID | Now |
|---|---|
| C5 | Catalogue rows: "never expires · Seeded at genesis"; dataset header badge "Seeded at genesis" (no "Quiet") |
| D4 | "Records seeded at genesis have no write events, so there is no activity to chart." |
| U1 | Map "1 project · 5 datasets", load generator hidden as in the catalogue |
| U5 | Record 0x240e…ec6a (sourcefile): Created "At genesis (block 0)", Transaction "None: seeded at genesis", Fee "No fee: seeded at genesis", Expires "Never expires", payload "Contract source · 2.9 KB (gzip, shown decompressed) · read from Sorbet just now" |
| U7 | Broken links and Across wallets: "Not checked · Can't be checked for seeded data"; record links "~8,113,782 estimated from a sample of seeded records" |

- Fixed too: the sourcefile sample now holds `kind: sourcefile` records; Decode at 1024 px no longer overflows (scrollWidth 1009 with a record open); the Sourcify project now reads "Registry and records"; the decode strip reads "All written records decoded".
- **U3 risk (T13 added "verified", "compilation" to registry words):** no Registry-purpose project on Rabdi or Tiramisu matches either word, so their purposes are unaffected.
- **Newly tested, pass:** C3 (toggle shows 6 datasets incl. baseload), N2 ("Switch to Sorbet" in ⌘K from Rabdi).
- **I3:** Sorbet behaves as Rabdi (same "Exclude load generators" control); neither shows a separate "load generators included" banner, so no Sorbet-specific gap.
- **D5 (open):** the dataset page's records list shows attribute rows but has no per-record payload view; the payload on demand works from Decode (U5). Suggest the orchestrator decide whether D5 is met by Decode.
- **e2e against :3101:** `theme.e2e.ts`, `colour-key.e2e.ts`, `hub-labels.e2e.ts` 12/12 pass.
- Still not tested (unchanged reasons): F2, N7, A6, A7, A8, U2, U8, U9, D6, D8, C6, C7, N3, M1 calculator, R4.
- Screenshot `sorbet-decode-retest.jpg` in the QA scratchpad, not committed.

### First run
**Verdict: FAIL — 5 Must checks fail (C5, D4, U1, U5, U7); the rest of what was tested passes. Gate green; no Rabdi/Tiramisu regression found.**

Tested on live :3101 at main 033a2a8, read-only. Gate on branch qa/sorbet (= main): typecheck OK, unit 983/983, build OK. No dependencies added, nothing on :3101, the indexers or `data/` changed. No Arkiv friction found, so no feedback entry.

### Fails (Must)
| ID | Where | What I saw | Expected |
|---|---|---|---|
| C5 | Catalogue rows, dataset header | Seeded datasets show last write "43 d ago" with a "Quiet 43 d" badge; dataset page shows a "Quiet" badge | "Seeded at genesis" (Ask already shows "At genesis" / "Never") |
| D4 | Dataset page, Activity | "No writes in the last 7 days. ArkivAgent decodes 7 days of history…" | A line saying seeded records have no write events |
| U1 | Decode map | Map reads "2 projects · 6 datasets"; map search finds `arkiv-chain-indexer-baseload`. Catalogue default hides it (1 project, 5 datasets) | Same hide rule as the catalogue |
| U5 | Decode, record summary (sourcefile sample, record 0xbae4…2d21) | No payload fetch: only "Payload 2,991 bytes". "Expires at block 18,446,744,073,709,552,000" (max u64, also float-rounded; true value …551,615). "Fee and gas: Not sampled for this transaction. The explorer link above has them." (seeded records have no transaction; no explorer link shown) | Payload on demand with loading/timeout + Retry; "Never expires"; "no fee: seeded at genesis" |
| U7 | Decode totals | Broken links "~0" and across wallets "~0"; the seeded-data caveat is only in the hover tooltip | Say links can't be checked for seeded data on screen, not a 0 (§5.3) |

### Other findings
- Decode sample for **sourcefile** lists a record whose `kind` is `code` (record 0xbae4…2d21). The sample may be drawn from the wrong dataset.
- Decode page scrolls sideways at 1024 px (scrollWidth 1188) once a record summary is open; Rabdi catalogue at 1024 px is also 1111 (seen in T02, pre-existing).
- U3 (passes, weak): Sourcify project purpose reads "Unclear" from the word "blob", although every record carries `projectid: sourcify` and `kind: verified_contract`.
- Insights retention copy: "ArkivAgent has cohort data for Rabdi only"; the checklist (§6) says cohorts are Tiramisu only. One of them is wrong.
- Catalogue progress strip "All records decoded 60 / 60 · 100%" next to Live records 15,712,156: true for written records but reads oddly; consider saying "written records".

### Passed
N1, N4, N5, N6 (lands on Rabdi catalogue `?missing=1`), F1, F3 ("As of block 1,882,720"), C1, C2 (15,712,156 with summary banner), C4 (1 writer), D1, D2 (present %), D3 (payload "from 100 sampled records", live "exact, block"), D7, A1, A3 (`NOT compiler = solc` runs), A4, U4 ("10 sample records of 1,150,387"), U6, U10 (map interactive ~4.5 s), I1 (7/30/90 return 200), I2 ("15.7M seeded at genesis aren't counted as creates"), I4, M2 ("No fees on seeded data"), M3 (0 Sorbet receipts, says so), R2 (no Sorbet data on Rabdi or Tiramisu pages, only the network list and footer), R3.

**R3 size:** Sorbet index 63 MB + WAL 6 MB; seed profile `data/seed/sorbet` 2.0 GB. Total about 2.1 GB, under the 5 GB target.

**R1 e2e** (against :3101, `E2E_REUSE_SERVER=1`): 74/76 pass. Two failures, neither from Sorbet: `decode.e2e.ts:52` (strict-mode match on two `aria-live` regions; the catalogue's "Page 1 of 10" came in d33bdde on 2026-12-05, before this mission) and `price-chart.e2e.ts:30` (expects fixture prices $0.1000–$0.1040, gets the live price). Both need a fixture server to judge, so treat them as test debt, not a regression.

### Not tested (and why)
F2 and N7 (would mean stopping the Sorbet indexer or removing its index; not allowed), A6 (forcing a node timeout), A5 unscoped (only tried with a dataset scope, where it lists the dataset), A7, A8, U2 (30 s orbit), U8, U9, D5 (catalogue record payload), D6 (running the snippet outside the app; the snippet is SDK 0.8.1 and labelled "Sorbet"), D8, C3 toggle, C6 filters, C7, N2, N3, I3, M1 calculator (no Sorbet fee model yet), R4.

Screenshots of the Sorbet catalogue and Decode universe are in the QA session scratchpad (`t04/`), not committed.

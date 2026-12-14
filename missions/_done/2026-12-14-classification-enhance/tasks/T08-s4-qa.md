# T08: S4 QA: classification UI pass

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** T07
- **Workspace:** branch test/classification-qa, worktree ~/dev/worktrees/arkiv-agent-classification-qa (created by the orchestrator from main); push this branch only. Test against the LIVE stack on :3101 (E2E_REUSE_SERVER=1); no preview needed

## Inputs
- T07 handoff; ASSESSMENT §4.7; PLAN Amendments; bench/context.md (reference cases and weak results).

## Milestones
- [x] On a preview of T07's candidate with S3 aggregates (scratch copies): Rabdi, Tiramisu, Sorbet at 1024 px and wider plus 375 px: project panel (strength word, no %, evidence by source, historical labelled, alternatives), By domain incl. Betting and Unclear + Total, catalogue domain filter incl. Betting, old-aggregate fallback
- [x] Reference cases visible as expected (market-data venue project, commodity auctions, trading calls, betting, receipts); keyboard and screen-reader text; report defects with repro

## Acceptance criteria
- [x] Full e2e against the preview; pass counts in Handoff; never run playwright install; no new deps; data/ and :3101 untouched

## Progress log
- 2026-12-14T16:04:55Z QA: tested the LIVE stack on :3101 (orchestrator instruction replaces the preview); full e2e plus manual pass on three networks at 1280 and 375 px. Verdict PASS with two findings for the orchestrator.

## Handoff

Candidate: main @ 5f9758b as live on :3101 (classifier and evidence panel live). Run 2026-12-14T16:04:55Z. Tested on :3101 instead of a preview, per the orchestrator's T08 message, so "old-aggregate fallback" was checked only as it shows live (baseline text, F08-1).

**Verdict: PASS**, with two findings below for the orchestrator. Neither blocks release.

- **e2e** (`E2E_REUSE_SERVER=1 PORT=3101 pnpm test:e2e`, worktree test/classification-qa): **79/79 passed**. No `pnpm install`, no `playwright install`, no new deps, `data/` and :3101 untouched.
- **By domain** (/decode, picker "By domain"). The group counts add up to the Total row on every network: Rabdi 617 (14 groups, Betting 3, Unclear 27 last), Tiramisu 164 (13 groups, Unclear 8 last; it has no betting projects, so it has no Betting group), Sorbet 1 (Files 1). At 375 px: no horizontal overflow, and the Total row is visible.
- **Project panel.** Read on Rabdi (finance 55/55, marketplace 46/46, betting 3/3, sampled unclear and agents), Tiramisu (finance 14/14, unclear 3) and Sorbet (1/1). Stage-2 results show a strength word (Strong/Moderate/Weak evidence) and no %. Evidence is grouped by source ("In its names / field names / values / record contents"). The historical baseline line is labelled ("Its names alone suggested finance." / "…gave no clue."). Alternatives show as "Also possible: X (moderate)". Unclear explains itself. At 375 px the panel wraps with no overflow.
- **Catalogue domain filter.** The Rabdi popover lists Betting and predictions. `?domain=betting` gives 6 datasets (strike.rounds, strike.epochs, bynomo.bets, lookout.v0.bounty, kizashi.market, lookout.v0.ruling) plus a "Domain: Betting and predictions" chip. Tiramisu `?domain=finance` gives 23. Sorbet offers only Files and storage. No overflow at 375 px.
- **Reference cases (live Rabdi).** Market data: Canton Venues, crossfare and swipr-mumbai26 are finance · market data (Strong); on Tiramisu canton-venues is the same. Commodity auctions: Fairtown (both entries) and Bid3 are Marketplace (Strong). Trading calls: Kallr (three entries, Strong), supercall and supercall-test-* are finance · trading signals. Betting: Strike is Betting · price predictions (Strong). Receipts: 0xb491…ada5 is finance · MEV analysis (Strong).
- **Keyboard and screen reader.** Domain headers are buttons with aria-expanded/aria-controls and are labelled by name plus count. The Total row has sr-only "projects". The strength and subcategory have sr-only comma separators. e2e covers the keyboard paths (purpose-explain, project-picker).

**Findings**
- **F08-1 (judge: by design, or should go).** 12 of 46 Rabdi marketplace projects still show the baseline text "N% of the evidence[, then finance]" with "Words in its names", not a strength word. Repro: :3101/decode (Rabdi), then By domain, then Marketplace, Show all, then open Whitepay (the 0x4d59… entry), Khetai, Freshmarket or Presettle. The panel shows e.g. "Marketplace, 44% of the evidence, then finance". Cause: `lib/purpose-view.ts:8-9,54` keeps the baseline text when stage 2 produced no result. It is by design in code, but it contradicts "no %" in the brief. Finance, betting and Tiramisu finance show no %.
- **F08-2 (copy nit).** The By domain intro says "the biggest domain first", but groups are sorted by live records (`lib/project-groups.ts:35`), not by project count. On Rabdi, Messaging and social (71 projects) comes before Files and storage (203); on Tiramisu, Health (14) comes first. Fix the copy ("most live records first") or the sort.

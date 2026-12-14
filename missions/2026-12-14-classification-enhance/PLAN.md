# PLAN — 2026-12-14-classification-enhance

## Scope
Deliver classification_enhance.md in stages. Stage 0 (this release) is assessment and plan only. Later stages are drafted below and get finalised from the T01 assessment, then go to Toby for approval.

## Stages (draft, refined by T01)
- **S0 Assess (T01, coder2):** Phase 1 trace (every file in the brief's table, followed through callers). Recheck the reference cases on the current data, read-only. Write down which evidence is available without new RPC calls and what a bounded sample would cost. Write the staged plan with tasks, owners, risks and acceptance per stage. Docs only, no code.
- **S1 Baseline and fixtures:** sanitised regression fixtures (the five reference cases, renamed variants, truncated preview, single-kind sample, venue-booking negative, unrelated-apps creator negative). An offline benchmark harness on snapshot copies. Baseline metrics per network (Sorbet's seeded data kept separate).
- **S2 Evidence:** tokeniser (snake, camel, hyphen, plurals, compounds, abbreviations). Discriminator values (kind, type). Bounded, deterministic payload sampling of structural keys and column arrays, with safe handling of truncated, binary and encrypted content. Historical schemas tagged separately.
- **S3 Contextual scoring:** a second-stage classifier for unclear, ambiguous and suspect results. Combined-signal rules. Related datasets (same creator plus namespace) as supporting evidence, without leaking between apps. Optional Finance subcategories. The baseline stays available.
- **S4 Explanation:** evidenceDetails, summary, alternatives, and a confidence that is not shown as a probability. The project detail view gets an evidence panel with a fallback for older aggregates. Filters, colours and APIs are preserved.
- **S5 Performance and benchmark:** runs during background aggregation, with caching, invalidation and a classifier version. Before-and-after benchmark, transition table, reviewed sample with tuning and evaluation sets kept apart. Security review of privacy and untrusted input (security). QA on the UI (qa).

## Non-goals
External AI services. New dependencies without the owner's OK. Name, ID or wallet overrides.

## Tasks
- T01 (coder2, frontier): S0 assessment and staged plan. Deliverable: `missions/2026-12-14-classification-enhance/ASSESSMENT.md`.

## Done criteria (S0)
ASSESSMENT.md is complete and accepted by the orchestrator, and the stages are presented to Toby for approval.

Approval: owner asked for the plan in chat (2026-12-14T13:38:41Z, A57). The stages after S0 wait for owner approval.

## Amendments
- 2026-12-14T14:37:02Z **OBJECTIVE (owner, chat, verbatim): "ok just to be clear the objective here is to REDUCE the number of projects classified as Unclear to near zero. Please ensure that objective is achieved."**
  Orchestrator's operating definition: per network, Unclear ≤ 5% of projects (Rabdi ≤ 31 of 617, Tiramisu ≤ 8 of 164), and Unclear only where the project has no readable evidence at all (no meaningful names, fields, values or text payload). Thin evidence gives a classification marked **weak** (owner's strength word), not Unclear. Accuracy guard: on an independently re-judged evaluation set, wrong results stay ≤ 10% and every weak result shows its evidence. S3 left Rabdi at 394 Unclear, so a new stage S3b (T09, coder2) is added and must land before go-live; S4 UI (T07) moves to the coder so both run in parallel. Go-live (indexer + app restart) happens once S3b and S4 are merged and the target is met.
- 2026-12-14T13:51:19Z Owner decisions (chat, answers to the orchestrator's 4 questions, ASSESSMENT §6):
  1. "Merge plan, start S1": ASSESSMENT.md merged; S1 released (T02 coder2 fixtures, T03 coder harness). Each later stage still comes to Toby before its code merge.
  2. Betting/predictions: **new primary category** (not a Finance subcategory). S3/S4 add a new ArchetypeId with colour (contrast-tested), filter id, label and copy; old aggregates without it keep working.
  3. Confidence display: **strong / moderate / weak** word plus evidence, no percentage, for stage-2 results.
  4. Rollout: **straight on**: after the S3/S4 code merge (owner OK), restart the indexers so the live map uses it; no env flag.
  - History refresh (§6.3): the orchestrator takes the proposed 15 minutes (not asked; revisit in S5 if the cost shows).

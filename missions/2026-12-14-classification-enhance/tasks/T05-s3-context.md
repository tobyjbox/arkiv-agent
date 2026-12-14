# T05: S3: contextual scoring (classifyContext) wired into the decode

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T04 (merged f5674e9)
- **Workspace:** branch feat/classification-context, worktree ~/dev/worktrees/arkiv-agent-classification-context (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.1-4.3, §4.6-4.8, §5 S3; PLAN.md Amendments (owner: **betting is a new primary archetype**; strength word, no %; rollout straight on).
- S1 fixtures (tuning vs evaluation split in their README); S2 ProjectEvidence; harness `pnpm bench:classify --candidate <name>`.

## Milestones
- [x] Fix the evaluation set BEFORE tuning: 40 Rabdi + 20 Tiramisu projects by a seeded hash of project id, stratified by baseline archetype, ≥10 non-Finance; record ids (hashed/sanitised) and expected categories with evidence in missions/.../bench/eval-set.md. Tune only on the tuning fixtures
- [ ] `classifyContext(evidence, baseline)`: weights, combined-signal rules (all 8 from the brief), related rule (creator + namespace, agreeing evidence only), conflicts → Unclear unless a clear margin; runs when baseline is unclear, margin ≤1 or a rule contradicts it. New primary archetype `betting` (id, label, ARCHETYPE_COLOR with the existing theme contrast tests, catalogue filter); Finance subcategories (market-data, trading-signals, mev-analysis, others only if evidence supports)
- [ ] Wire into `decodeAggregates`: baseline kept (stored as `baseline` when overridden), optional Purpose fields `classifier`, `subcategory`, `strength` (strong/moderate/weak), `alternatives`, `evidenceDetails` (≤12, allow-listed terms only), `Decode.classifierVersion`; per-network evidence-hash cache; old `decode:v1` aggregates still load. Move the history summary read off the aggregate step (background refresh or incremental) so no run exceeds the budget
- [ ] Harness candidate `context`: Rabdi/Tiramisu/Sorbet before-after tables, transitions; tuning vs evaluation results reported separately with disagreements

## Acceptance criteria
- [ ] Canton → Finance/market-data, also renamed; Fairtown → Marketplace; Kallr entries agree (finance/trading-signals) without merging identities; unrelated-apps creator doesn't leak; venue-booking not Finance; generic words alone never classify; Strike/Bynomo → betting
- [ ] Deterministic under row order; Unclear kept when weak or contradictory
- [ ] Added aggregate time on Rabdi ≤1.5 s every run (S2+S3), peak memory reported
- [ ] UI: only what typecheck needs for the new archetype (colour, label, filter); the evidence panel and strength display are S4. Existing filters, colours, URLs keep working
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no RPC; no new deps (never axe-core); no session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T14:14:26Z M1: evaluation set fixed before any classifyContext code: 40 Rabdi + 20 Tiramisu (seeded hash, strata = baseline archetype, seats ∝ √size) + the 2 Rabdi reference cases; bench/eval-set.md and eval-set.json; harness `--eval-sample` (selection in classify-bench-eval.ts).

## Handoff

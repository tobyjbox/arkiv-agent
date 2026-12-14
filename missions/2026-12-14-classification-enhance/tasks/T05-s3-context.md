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
- [x] `classifyContext(evidence, baseline)`: weights, combined-signal rules (all 8 from the brief), related rule (creator + namespace, agreeing evidence only), conflicts → Unclear unless a clear margin; runs when baseline is unclear, margin ≤1 or a rule contradicts it. New primary archetype `betting` (id, label, ARCHETYPE_COLOR with the existing theme contrast tests, catalogue filter); Finance subcategories (market-data, trading-signals, mev-analysis, others only if evidence supports)
- [x] Wire into `decodeAggregates`: baseline kept (stored as `baseline` when overridden), optional Purpose fields `classifier`, `subcategory`, `strength` (strong/moderate/weak), `alternatives`, `evidenceDetails` (≤12, allow-listed terms only), `Decode.classifierVersion`; per-network evidence-hash cache; old `decode:v1` aggregates still load. Move the history summary read off the aggregate step (background refresh or incremental) so no run exceeds the budget
- [x] Harness candidate `context`: Rabdi/Tiramisu/Sorbet before-after tables, transitions; tuning vs evaluation results reported separately with disagreements

- [x] Security findings from T06 (sec/classification-evidence@09f9f6e, cherry-pick its repro tests): **S6-M1** reject the whole source string before splitting when it looks like an identifier or contact (0x hex, 8+ hex run, '@', 16+ char letter/digit mixes) for every source incl. values; payload columns get SAFE_VALUE + max chars and drop items with whitespace. **S6-L1** depth as a counter, refuse input over ~4 KB in payloadKeys. Turn the it.fails repros into passing tests

## Acceptance criteria
- [ ] Canton → Finance/market-data, also renamed; Fairtown → Marketplace; Kallr entries agree (finance/trading-signals) without merging identities; unrelated-apps creator doesn't leak; venue-booking not Finance; generic words alone never classify; Strike/Bynomo → betting
- [ ] Deterministic under row order; Unclear kept when weak or contradictory
- [ ] Added aggregate time on Rabdi ≤1.5 s every run (S2+S3), peak memory reported
- [ ] UI: only what typecheck needs for the new archetype (colour, label, filter); the evidence panel and strength display are S4. Existing filters, colours, URLs keep working
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no RPC; no new deps (never axe-core); no session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T14:14:26Z M1: evaluation set fixed before any classifyContext code: 40 Rabdi + 20 Tiramisu (seeded hash, strata = baseline archetype, seats ∝ √size) + the 2 Rabdi reference cases; bench/eval-set.md and eval-set.json; harness `--eval-sample` (selection in classify-bench-eval.ts).
- 2026-12-14T14:24:52Z M2-M3: classifyContext + rules + betting archetype; wired into decodeAggregates with cache; history read moved after the store (93a7675). Every S1 fixture case passed on the first run of the rules.
- 2026-12-14T14:24:52Z M4: harness `context` candidate on Rabdi/Tiramisu/Sorbet snapshots; bench/context.md. Gate green; to review.

- 2026-12-14T14:27:04Z M5 (T06 amendment, seen after M4 on merging main): S6-M1 and S6-L1 fixed, repro tests passing; bench rerun, same classification results. Gate green; to review.

- 2026-12-14T14:27:22Z Notification intent: T05 review, candidate 241056016617bdedd10c91be1d7bbd6f3ed52183, board dba86ff; one ak-nudge (kind review) to arkiv-agent_orchestrator_claude-code_opus-5.5-med; result in the coder2 agent log.

## Handoff
- **Branch:** feat/classification-context. Commits: ecf7232 (evaluation set, fixed before any classifier code), 93a7675 (code), 249411f (bench and handoff), a merge of main (the T05 amendment), then the T06 fixes and the final bench.
- **What (packages/decode):**
  - `context-rules.ts`: the stage-2 vocabulary (the baseline words plus domain words the evidence carries), and 9 combined-signal rules: the brief's 8 (market data, commodity auction, insurance, betting, securities/invoice finance, trading signals, AI agents, shipping) plus MEV analysis. Each rule has a fixed summary sentence.
  - `context.ts`: `classifyContext({ evidence, baseline, margin })`.
    - **Scoring:** a term counts once per archetype, at its strongest occurrence. Weights are 3 for own strong terms, 2 for payload terms (only when 2 or more match), 1 for supporting, related and historical terms, and 0.5 for generic words. Related terms count only when an own strong term agrees. With 3 or more datasets, one dataset is capped at 40% of the score.
    - **Rules:** a rule fires when it has `need` families, from 2 or more sources or datasets, including at least one own strong term.
    - **When it decides:** only when the baseline is Unclear, wins by a margin of 1 word or less, rests on generic words (fewer than 2 non-generic terms in stage 2), or a rule contradicts it. Otherwise the baseline stands. A same-category rule only adds its subcategory.
    - **Unclear stays:** conflicting rules of equal weight, or a top score under 6 or under 1.5 times the runner-up, give Unclear. A narrow but supported baseline is kept.
  - `purpose.ts`: `betting` ("Betting and predictions") with no baseline words, so the baseline vote is unchanged. Also adds `rankVotes` and `voteMargin`.
  - `types.ts`: optional `Purpose` fields `classifier`, `subcategory`, `strength` (a word, never a %), `summary`, `evidenceDetails` (at most 12, safe terms, each with its source), `alternatives` and `baseline` (when overridden). Also `Decode.classifierVersion`.
  - `decode.ts`: `decodeAggregates` gathers evidence with `history: "current"` and classifies through `contextClassifier`, which keeps a per-network map of project id to (evidence hash, result). `CLASSIFIER_VERSION` and `EVIDENCE_VERSION` are part of the hash. `context: false` gives the baseline alone, for the benchmark.
  - `evidence-load.ts`: the aggregate step never reads history.
    - `currentHistory()` uses the summary in memory, else the stored `decode:history:v1` aggregate, else none (only on a network's very first run).
    - `refreshHistory()` runs in `storeAggregates` **after** the store, at most every 15 minutes, and stores the summary.
  - `evidence.ts`: **an S2 change, flagged.** People fields (author, team, org, owner, winner and others) and identifier fields (`*Id`, `_id`, `*Ref`, `*Hash`) no longer give categorical values, because first names were reaching evidence through `author`, `team` and `org` on Rabdi. `EVIDENCE_VERSION` goes to 2.
- **App:** `betting` gets the colour `#b5e853` (lime) in `ARCHETYPE_COLOR`. New theme tests check that every purpose colour is at least 4.5:1 on the black scene, and that betting's hue is at least 30° from every other chromatic purpose colour. Labels and the catalogue filter come from `ARCHETYPES`. No panel or strength UI (that is S4). The panel still prints the confidence share for every result.
- **Harness:**
  - `--candidate context` runs the decode as production does; the stored decode and the harness give 0 mismatches.
  - Decode timings are measured, with and without the contextual stage; the history refresh is shown apart.
  - The evaluation set is scored on every run (`--eval-set`). `--eval-sample` draws the set.
- **Results (bench/context.md):**
  - **Rabdi:** Unclear 421 → 394, Finance 12 → 31, 108 projects change category, evaluation errors 1 → 0 (35 right, 7 acceptable of 42). Added aggregate time is **324 to 408 ms** over three runs, warm and including S2. The history refresh outside the step takes 1.1 s. Peak memory 802 MB.
  - **Tiramisu:** Unclear 118 → 106, evaluation errors 0 → 0 (16 right, 4 acceptable of 20). Added time 62 ms.
  - **Sorbet:** unchanged.
- **Acceptance evidence:**
  - The fixture tests in `context.test.ts` cover Canton (also renamed) → Finance/market-data, Fairtown → Marketplace, Kallr's 3 entries → finance/trading-signals with distinct ids, no related leak in the unrelated apps, venue-booking not Finance, generic words alone giving Unclear, and Strike/Bynomo → betting.
  - Results are identical under reversed and reshuffled record order.
  - The budget is met: at most 1.5 s on every run, now that history is out of the step.
- **T06 security findings (folded in):**
  - **S6-M1:** `terms()` drops a whole string that looks like an identifier or contact (a 0x address or hash, a hex run of 8+, `@`, or a 16+ character letter-and-digit token), for every source including values. Payload column items must be header-shaped (`SAFE_VALUE`, at most 32 characters, no spaces). The `columns` and `headers` keys themselves are no longer evidence.
  - **S6-L1:** `payloadKeys` tracks object depth as a counter and refuses input over 4 KB.
  - T06's repro tests (`evidence-security.test.ts`, taken from 09f9f6e) now pass as plain tests, with one more for column items.
- **Gate:** unit 1130/1130 (114 files), tsc clean in every package and the app, `next build` exit 0. Indexes were read only through `sqlite3 -readonly` / `.backup` copies (scratch, deleted). No running service touched, no RPC, no new dependencies. No Arkiv friction found.
- **Deviations, flagged:**
  1. The S2 evidence privacy fix above (`EVIDENCE_VERSION` 2).
  2. A 9th rule, MEV analysis, beyond the brief's 8. The receipts case needs it, and the evidence supports it.
  3. `securities` and `insurance` subcategories added, as the evidence supports them.
  4. 31 Rabdi projects go from a category to Unclear (26 Agents, mostly one app classified only by the generic `model` and `run`). This follows the generic-words rule; see the findings in bench/context.md.
  5. On a network's very first indexer run, nothing is stored yet, so history is left out until the post-store refresh.
  6. The judgements in the evaluation set are mine (coder2). S5 or QA may want to re-review them.

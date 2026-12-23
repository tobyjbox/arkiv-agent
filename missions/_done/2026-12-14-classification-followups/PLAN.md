# PLAN — 2026-12-14-classification-followups

## Scope
Fix the remaining error patterns from QA3's blind check, and make the old project-picker e2e pass on single-project networks.

## Tasks
- T01 (coder2, frontier): classifier pattern fixes on T15's misses: DeFi-site monitoring/scanners -> telemetry (not finance); Unclear despite purpose words (episodes/verdicts, licensed clips, others in t15-results); Files only with real file evidence (swarm/sha cases); shops/dispatch (pick the evidenced domain). Tune on all existing sets (none is blind now); re-bench all networks; update SCORING.md. CLASSIFIER_VERSION bump.
- T02 (qa, fresh blind session): new 60-project whole-map blind check of T01's branch; judgements committed before outputs. Depends T01.
- T03 (coder, fast): the 6 project-picker e2e that fail on Sorbet (assume >1 domain group and writer groups): skip or adapt on single-project networks; full e2e green on all three networks against :3101.

## Done criteria
Blind accuracy at or above 80% right+acceptable with fewer wrong than T15 (12/60); Unclear not higher than live (13.9% / 16.0%); e2e green on all three networks; owner OK before the classifier goes live.

## Amendments

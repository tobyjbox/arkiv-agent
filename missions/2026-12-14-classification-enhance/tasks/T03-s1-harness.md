# T03: S1b: offline classification benchmark harness and baseline metrics

- **Persona:** coder
- **Model tier:** standard
- **Depends on:** T01
- **Workspace:** branch feat/classify-bench, worktree ~/dev/worktrees/arkiv-agent-classify-bench (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §5 S1 (T-S1b), §2.4-2.5 (aggregate path, sizes), §4.5 budget; classification_enhance.md Phase 5 (metrics table).

## Milestones
- [ ] packages/indexer/src/classify-bench.ts (plus a pnpm script): snapshot each index with sqlite3 .backup into a scratch dir (source read-only), build catalogue + decode inputs, run a pluggable classifier (baseline now; stage 2 slots in later), write JSON + a markdown table per network (network, indexed block, snapshot hash, sampling settings)
- [ ] Metrics per Phase 5: totals, classified, unclear, finance, category transitions (baseline vs candidate), classification runtime, total aggregate runtime, peak RSS; Sorbet seeded data as a separate row
- [ ] Baseline run recorded in missions/2026-12-14-classification-enhance/bench/baseline.md (reproduces ~617 projects / 421 Unclear on Rabdi at its block)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); harness has unit tests for the metric maths
- [ ] Never writes to data/ or the live indexes; never touches running services; scratch copies deleted or kept outside the repo
- [ ] No new dependencies (never axe-core); no session IDs, emails or home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T13:51:38Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-classify-bench

## Handoff

# T03: S1b: offline classification benchmark harness and baseline metrics

- **Persona:** coder
- **Model tier:** standard
- **Depends on:** T01
- **Workspace:** branch feat/classify-bench, worktree ~/dev/worktrees/arkiv-agent-classify-bench (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §5 S1 (T-S1b), §2.4-2.5 (aggregate path, sizes), §4.5 budget; classification_enhance.md Phase 5 (metrics table).

## Milestones
- [x] packages/indexer/src/classify-bench.ts (plus a pnpm script): snapshot each index with sqlite3 .backup into a scratch dir (source read-only), build catalogue + decode inputs, run a pluggable classifier (baseline now; stage 2 slots in later), write JSON + a markdown table per network (network, indexed block, snapshot hash, sampling settings)
- [x] Metrics per Phase 5: totals, classified, unclear, finance, category transitions (baseline vs candidate), classification runtime, total aggregate runtime, peak RSS; Sorbet seeded data as a separate row
- [x] Baseline run recorded in missions/2026-12-14-classification-enhance/bench/baseline.md (reproduces ~617 projects / 421 Unclear on Rabdi at its block)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); harness has unit tests for the metric maths
- [ ] Never writes to data/ or the live indexes; never touches running services; scratch copies deleted or kept outside the repo
- [ ] No new dependencies (never axe-core); no session IDs, emails or home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T13:51:38Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-classify-bench
- 2026-12-14T13:56:58Z done: candidate 801eb7f on feat/classify-bench (pushed). Gate green (typecheck; unit 109 files / 1015 tests; build). Baseline run: 18 s for three networks, snapshots deleted.
- 2026-12-14T13:56:58Z NOTIFY review -> orchestrator via ak-nudge: recorded as pending, no watcher running; not resent

## Handoff

- **Candidate:** `801eb7f` on `feat/classify-bench` (harness `b91bc84`, baseline `801eb7f`), pushed.
- **Run it:** `pnpm bench:classify [--network rabdi,tiramisu,sorbet] [--source-dir data] [--seed-dir <dir>] [--out <dir outside the repo>] [--candidate baseline] [--keep]`. Run from a worktree, pass `--source-dir <main checkout>/data`. Defaults: every network with an index in the source dir; out under the OS temp dir.
- **How it works (`packages/indexer/src/classify-bench.ts`):**
  - Per network: `sqlite3 "file:<index>?mode=ro" .backup` into `<out>/snapshots/`, sha256 of the copy; the seed profile (if any) copied beside it and hashed. `--out` inside the repo is refused.
  - A child process per network (so peak RSS is per network), with that network's `DATABASE_URL*` and `ARKIV_SEED_DIR` pointing at the copies. It times the production path on the snapshot: `loadCatalogue`, `decodeAggregates`, `pulseAggregates`, `costAggregates`.
  - `benchProjects` groups datasets exactly as `assembleDecode` does (load generators out, seeded copies win). The `baseline` classifier rebuilds the production vocabulary; `baselineMismatches` checks it against the stored decode's purposes (0 on all three networks).
  - Classifiers are a registry (`CLASSIFIERS`): name, declared sampling settings, `classify(BenchProject) => Purpose`. S2/S3 add theirs and pass `--candidate <name>`. A `BenchProject` carries its catalogue datasets, never the inferred name.
  - Writes `<network>.json` (report + per-project rows), `<network>.md` and `report.md`; deletes the snapshots unless `--keep`. No writes to `data/`, no RPC, no running service touched. `packages/decode` is untouched (T02 works there).
- **Metrics (`classify-bench-metrics.ts`, pure, unit-tested):** total projects, live records, classified, unclear, finance; projects changing category, unclear->classified, classified->unclear; per-archetype counts; transition table (off-diagonal cells); classification runtime (classifier alone); total aggregate runtime (catalogue + decode + pulse + cost; candidate figure is an estimate with its classify time swapped in, until S5); peak RSS. Scopes all / written / genesis-seeded, the latter two shown on networks with seeded projects (Sorbet). "Incorrect classifications in reviewed sample" is n/a until S5.
- **Baseline** (`missions/2026-12-14-classification-enhance/bench/baseline.md`):

  | Network | Block | Projects | Unclear | Finance | Agg. runtime | Peak RSS |
  |---|---:|---:|---:|---:|---:|---:|
  | Tiramisu | 3,203,181 | 164 | 118 | 2 | 3.9 s | 330 MB |
  | Rabdi | 1,935,066 | 617 | 421 | 12 | 3.9 s | 759 MB |
  | Sorbet | 2,047,558 | 1 (genesis-seeded, 15.7M live) | 0 | 0 | 0.1 s | 177 MB |

  Rabdi reproduces the assessment (617 / 421 / 12). Classifier alone: 1.5 ms Tiramisu, 5.8 ms Rabdi.
- **Coverage noted in the report:** 30,927 of 161,134 live Rabdi records undecoded (outside every classifier); Sorbet's 55 of 60 indexed live records undecoded; Sorbet seeded evidence is profile-only.
- **Tests:** `packages/indexer/test/classify-bench.test.ts` (11): summary and transition maths (incl. row-order independence), scopes, runtime sums/estimate, Phase 5 table rendering, seeded tables only where seeded projects exist, grouping like the decode, baseline vocabulary (the Canton-style case stays Unclear), `sqlite3 .backup` copy leaves the source unmodified.
- **Notes:** No new dependencies (uses the `sqlite3` CLI already used for snapshots). No Arkiv friction. `baseline.md` is on the task branch (merges with the code), not committed to main by me.


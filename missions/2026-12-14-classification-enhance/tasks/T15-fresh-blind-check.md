# T15: fresh blind check of the T14 classifier

- **Persona:** qa (a FRESH session with no prior view of classification outputs)
- **Model tier:** fast
- **Depends on:** T14 (accepted 4e8906f on feat/classification-patterns, unmerged)
- **Workspace:** branch test/classification-blind4 from origin/feat/classification-patterns, worktree ~/dev/worktrees/arkiv-agent-classification-blind4; push this branch only. Never pnpm install there; copy link dirs per T11's worktree note (`cp -RP` per-package node_modules, copy packages/db/src/generated) so the bench runs T14's code, not main's

## Milestones
- [x] Draw 60 projects (40 Rabdi, 20 Tiramisu) by a seeded hash you choose and record, from ALL projects (not only former-Unclear), excluding handles in fresh40, blind45, blind3, t12-judgements and both eval sets. Judge each from evidence only using judging-guide.md; commit judgements BEFORE seeing any output
- [x] Then run T14's classifier on read-only snapshot copies and compare: right/acceptable/wrong per network, by strength, Unclear count in the sample, each wrong one with evidence

## Blindness
Before judgements are committed, do not read: the live map or panel, bench/*.md or *.json results, any eval/blind/t12 sets, other sessions' notes.

## Acceptance criteria
- [x] Commit order shows judgements before outputs; data/ read-only (snapshot copies); no new deps; hashed handles only, no wallet addresses or free text

## Progress log
- 2026-12-14T17:07:52Z QA3: sample drawn (seed classification-enhance/t15-fresh/2026-12-14, overlap 0), 60 judgements committed 4e371c9; compare on snapshots committed 941dd6e.

## Handoff
- Branch `test/classification-blind4` @ 941dd6e (pushed). Judgements 4e371c9 precede outputs 941dd6e. Results: `bench/t15-results.md` / `.json`; new tools `packages/indexer/src/fresh-sample.ts`, `fresh-compare.ts` (no new deps; data/ untouched, snapshots via sqlite3 .backup ro, sha256 re-verified). Evidence files kept outside git (raw terms include person names).
- T14 on a fresh all-project sample: rabdi 28 right / 2 acceptable / 10 wrong (75%); tiramisu 12/6/2 (90%); overall 80%. Unclear given 5/60 (8.3%; rabdi 12.5%), 3 of them wrongly Unclear.
- Weak answers are the soft spot: 6/15 wrong vs 2/23 moderate.
- Wrong patterns: DeFi-site monitoring read as finance (2); Unclear despite purpose words (3: episodes/verdicts, licensed clips); files with no real file evidence (2, likely swarm/sha); shops/dispatch as marketplace (2).
- Verdict: accuracy acceptable for go-live in my view if the owner accepts ~20% wrong; the monitoring→telemetry and Unclear-with-purpose-words patterns are cheap follow-ups. Single judge caveat.

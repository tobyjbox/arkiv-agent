# T19 — CLI network flags and command hints (T06 Q1, Q2, Q5, Q6)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (QA findings from T06; base: main, current tip)
- **Workspace:** branch fix/cli-network, worktree ~/dev/worktrees/arkiv-agent-cli-network (from main; never push)

## Inputs
- T06 QA handoff (`tasks/T06-qa.md` ## Handoff, "Findings (reproduction)"): each finding below has its repro there
- Q1 (medium): `pnpm aggregates` ignores `--network` (packages/indexer/src/aggregates-cli.ts); use cliNetwork() + setDefaultNetwork like fees.ts/verify.ts
- Q2 (low): UI command hints omit `--network` (results-pending.tsx, sync-indicator.tsx:25, decode-progress.tsx:72, insights/page.tsx:92, catalogue/page.tsx:27); add `--network tiramisu` off the default network, as index-not-built.tsx does
- Q5 (low): network menu says Tiramisu "Live · block N" while the sync indicator says "index not updating"; make them agree
- Q6 (trivial): "Interpreted as 1 conditions." plural
- Also: index-not-built.tsx Rabdi copy still says the first run uses the public endpoint and takes several hours; with an access key it runs keyed + public in parallel (A11). Make it accurate for both cases

## Milestones
- [ ] Fix each finding listed above, with a test that fails before and passes after
- [ ] Re-run each finding's repro from the T06 handoff and record the result
- [ ] Gate green; handoff

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e no worse than main (46/46 per T06)
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

# T14 — Network scope hardening (T07 findings L1, I1)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (start after your T13; base: main, current tip)
- **Workspace:** branch fix/network-scope, worktree ~/dev/worktrees/arkiv-agent-network-scope (from main; never push)

## Inputs
- T07 security review (Handoff in `tasks/T07-security.md`), verdict GO
- **L1 (Low):** `packages/db/src/path.ts` `processDefault = "tiramisu"` while the app defaults to Rabdi. An async server component that reads the index outside `onPageIndex`/`onIndex` silently reads Tiramisu on a Rabdi page. Make the app process fail loudly when no network scope is set (e.g. `setDefaultNetwork(null)` at app start so `activeNetwork()` throws). CLI tools (indexer, fees, verify) keep their own default
- **I1 (Info):** wrap the error paths that skip `redactKeys` as defence in depth: `packages/ask/src/run-rabdi.ts:51`, `packages/indexer/src/cli.ts:89`, `packages/indexer/src/fees.ts:61` (check exact lines at current main)
- I2 (app does not check index chainId) is out of scope

## Milestones
- [ ] L1: unscoped index read in the app throws; a unit test proves it; every existing page and route still scoped
- [ ] I1: the three error paths redact keys; a unit test covers at least one
- [ ] Gate green and handoff written

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e suite no worse than main
- [ ] No behaviour change for correctly scoped reads; CLI defaults unchanged
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

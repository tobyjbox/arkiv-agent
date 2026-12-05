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
- [x] L1: unscoped index read in the app throws; a unit test proves it; every existing page and route still scoped
- [x] I1: the three error paths redact keys; a unit test covers at least one
- [x] Gate green and handoff written

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e suite no worse than main
- [ ] No behaviour change for correctly scoped reads; CLI defaults unchanged
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T00:59:06Z claimed and started (worktree fast-forwarded to main ee953e3).
- 2026-12-05T01:04:18Z M1-M3 done, commit 32093c9. Gate: unit 731/731, typecheck, build green; e2e 35/38 on branch and 35/38 on main (same 3 failures).

## Handoff
**Candidate:** branch `fix/network-scope`, commit 32093c9 (task file commit on top). Not pushed.

**L1: unscoped index reads throw in the app**
- `packages/db/src/path.ts`: the process default can be `null`. `activeNetwork()` throws ("Index read outside a network scope: wrap it in withNetwork …") when there is neither a `withNetwork` scope nor a default. Readers that default their network argument (`readDb`, `databasePath`, `historyStatus`, `writeDescription`, …) therefore throw before opening any file. An explicit network still needs no scope.
- `apps/arkiv-agent/lib/db.ts`: `setDefaultNetwork(null)` at module load. The layout, every page and every API route import this module (checked: the only exception is `app/page.tsx`, a bare redirect with no reads), so it runs before any read.
- CLI defaults are unchanged: the indexer, fees and verify still call `setDefaultNetwork(network)`, and with nothing set the default stays Tiramisu.
- Tests: `packages/db/test/network-scope.test.ts` (CLI default stays Tiramisu; null default throws for `activeNetwork`, `databasePath` and `readDb`; scoped reads work, including across an await) and `apps/arkiv-agent/lib/db-scope.test.ts` (with `lib/db` loaded, an unscoped read throws and `onIndex` reads its network).
- Every page and route is still scoped: a crawl of the branch build (all 6 pages with no network, `?network=tiramisu` and `?network=rabdi`; the changes, catalogue, glm-history and datasets APIs) returned 200, 308 (canonical Rabdi redirect) or 503 (Rabdi API, index not built), with **zero** "outside a network scope" errors in the server log. The e2e server log also had zero.

**I1: keys redacted on the three error paths**
- `packages/ask/src/run-rabdi.ts` catch: `redactKeys(...)` around the one-line message.
- `packages/indexer/src/cli.ts` retry loop and `packages/indexer/src/fees.ts` per-tx error: `safeMessage(error)` (setup.ts, which is `redactKeys`). One side effect: a non-Error thrown value is now logged as a string, not an object (log text only).
- Test: `packages/ask/src/run-rabdi.test.ts` reaches the outer catch with an error carrying the key raw and URL-encoded. It fails without the fix (key in the message) and passes with it.

**Gate**
- Unit 731/731 (main 725 plus 6 new), typecheck and build green.
- E2E (real Chrome with the sandbox on, through an uncommitted local config: this Mac has no Playwright bundled browser) on a migrated copy of the run's Tiramisu index, with no Rabdi index built: branch 35/38, main (245aefd) 35/38 in the same environment, with the same 3 failures (financials calculator; price chart x2: the calculator does not render on this stale index copy). No worse than main.

**Deviations / notes**
- None from the spec. No Rabdi index exists on this machine, so Rabdi pages were exercised only to the "index not built" state. The scope mechanism is the same for both networks and is covered by the unit tests.
- Arkiv feedback: none (app-internal hardening).

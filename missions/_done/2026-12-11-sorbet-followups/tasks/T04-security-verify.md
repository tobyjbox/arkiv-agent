# T04: Security verify L2 + I1

- **Persona:** security (security-whitehat)
- **Model tier:** alt-frontier
- **Depends on:** T01, T02
- **Workspace:** read-only on main after T01 and T02 merge; findings in this file, committed on branch sec/followups (worktree ~/dev/worktrees/arkiv-agent-sec-followups, created at release)

## Milestones
- [x] L2 fix holds (crafted names/values cannot change the node query), I1 fix holds (no key or RPC credential in Ask errors)
- [x] Handoff: confirm or findings

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [x] No new dependencies (never axe-core)
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/`
- [x] Never run `playwright install`

## Progress log
- 2026-12-11T10:34:51Z verified on main 909360d. Gate green: typecheck, vitest 108 files / 1004 tests, next build (first build run failed with no output, rerun passed; no code change between).

## Handoff
**Result: L2 and I1 confirmed fixed; no new findings.**
- **L2 holds.** `seededQueryFor` builds the query only when `isQueryName` (SDK `isValidAttributeName`: letter first, then `[A-Za-z0-9._-]`, at most 32 bytes, no `$`) passes, so a name can't carry spaces, quotes, parentheses or operators. Values go through SDK `str()` (rejects control characters and over 128 bytes), then quotes are doubled. That matches the SDK's own query writer (`str('${value.replaceAll("'", "''")}')` in sdk 0.8.1 query.js), and the SDK states a doubled quote is the only escape, so a backslash is literal. On a skip the live list isn't read and the page says why.
- **I1 holds.** `run.ts` passes the first error line through `redactKeys`; `.env.example` and README say RPC URL overrides must not embed credentials. Residual (accepted, info): a credential put in an override URL anyway isn't redacted; the docs now cover it.
- No Arkiv friction beyond F26, which T01 answered from the SDK.

## Handoff


# T02: I1: redact Ask raw error; RPC URL note

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch fix/ask-error-redact, worktree ~/dev/worktrees/arkiv-agent-ask-error-redact (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T02 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T07-sorbet-security.md` ## Handoff.

## Milestones
- [x] `redactKeys` on the raw error line in packages/ask/src/run.ts; docs note: `ARKIV_*_RPC_URL` overrides must not embed credentials
- [x] Tests; stop your old :3102 preview process

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-11T10:28:24Z claimed by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-ask-error-redact
- 2026-12-11T10:30:08Z done: candidate bb42498 on fix/ask-error-redact (pushed). Gate: typecheck clean, unit 108 files / 997 tests pass, build ok. :3102 preview stopped.
- 2026-12-11T10:30:08Z NOTIFY review -> orchestrator via ak-nudge (queued)

## Handoff

- **Candidate:** `bb42498` on `fix/ask-error-redact` (from main 7dad1dd), pushed.
- **Fix:** `packages/ask/src/run.ts` wraps the raw first error line in `redactKeys` (same as `run-rabdi.ts`). Applies to Tiramisu and Sorbet Ask; Rabdi was already redacted.
- **Tests:** new `packages/ask/src/run.test.ts`: a configured key, raw and URL-encoded, becomes `<key>`; an error with no key is unchanged. The key test fails without the fix (checked).
- **Docs:** `.env.example` and README env section say `ARKIV_*_RPC_URL` overrides must not embed credentials (no `user:pass@`, no key in path or query); keys go in `*_API_KEY` / `*_ACCESS_KEY`, which are redacted. README table also gains the missing `ARKIV_SORBET_RPC_URL` row.
- **Gate:** typecheck clean; unit 108 files, 997 tests pass; build ok. No new dependencies. No Arkiv friction found (no feedback entry).
- **Other:** old :3102 T14 preview stopped. Indexers, :3101 and `data/` untouched.
- **For T04 (security):** check run.ts error branch and the docs note; redaction covers only configured key values, so a credential embedded in an RPC URL itself is still not redacted, hence the docs rule.


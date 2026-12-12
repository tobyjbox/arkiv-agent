# PLAN — 2026-12-11-sorbet-followups

## Scope
Close the Sorbet mission's follow-ups: two low-severity security hardening fixes, two failing e2e tests, tidy-up.

## Non-goals
New features; changing Rabdi/Tiramisu behaviour; any change to the seed profile or data/.

## Tasks
- T01 (coder2, fast): L2: validate the seeded discriminator attribute name in `apps/arkiv-agent/lib/seeded.ts` `seededQuery` against the attribute-name grammar, escape or reject the value safely, skip the live list on mismatch; tests.
- T02 (coder, fast): I1: wrap the raw error line in `packages/ask/src/run.ts` (~line 117) in `redactKeys`; document that `ARKIV_*_RPC_URL` overrides must not embed credentials; tests. Stop your old :3102 preview.
- T03 (qa, fast): fix the e2e debt: `decode.e2e.ts:52` (strict-mode match on two aria-live regions) and `price-chart.e2e.ts:30` (asserts fixture prices but gets the live price: make it deterministic, e.g. route/mock the price fetch in the test). Full e2e green against a scratch stack and :3101.
- T04 (security, alt-frontier): verify T01 and T02 fixes on main. Depends T01, T02.
- Orchestrator: merge, deploy :3101, remove the profiler scratch worktree once nothing runs from it.

## Done criteria
- L2 and I1 fixed with tests and verified by Security; e2e suite green (no known failures); gate green (unit, typecheck, build, e2e); deployed on :3101; Arkiv friction logged if any; hygiene clean.

Approval: owner in chat, 2026-12-11T10:27:52Z (A55: "Yes, run them").

## Amendments

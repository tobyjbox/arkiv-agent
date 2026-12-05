# T13 — Fix the pre-existing decode e2e failure

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** — (pre-existing on main; base: main, current tip)
- **Workspace:** branch fix/decode-e2e, worktree ~/dev/worktrees/arkiv-agent-decode-e2e (from main; never push)

## Inputs
- A14 (owner): fix it now; the mission's done criteria need prod e2e green
- Failure reported by T05 (Coder2): `apps/arkiv-agent/e2e/decode.e2e.ts:52` expects phase `decoding` with 3 waiting, but `apps/arkiv-agent/lib/decode-progress.ts` (unchanged since 2026-10-29) returns `nearly-done` when fewer than 50 records wait. It fails on main too
- The decode progress spec in `design/` (find the phase table) decides which side is right

## Milestones
- [x] Reproduce on main and find which side is wrong (test or phase rule), citing the spec
- [x] Fix the wrong side only; no other change to decode behaviour
- [ ] Full e2e run on main green (38/38), unit tests unchanged

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e decode suite green; no behaviour change unless the spec says the code is wrong (then say so in the handoff)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T00:52:51Z claimed and started (worktree fast-forwarded to main 731016d).
- 2026-12-05T00:58:07Z M1-M2 done, commit 6b74af1. M3 not reached here: 6 other e2e tests fail on unchanged main in this environment (see Handoff).

## Handoff
**Candidate:** branch `fix/decode-e2e`, fix commit 6b74af1 (task file commit on top). Not pushed.

**Which side was wrong: the test.** design/07, phase table: **Nearly done** = "under 0.5% waiting or under 50 records". `lib/decode-progress.ts:79` implements exactly that (`waiting < 50 || waiting / total < 0.005`) and is unchanged since 0eec6e2 (2026-10-29). The failing step (`decode.e2e.ts`, test at line 52, assertion at line 79) sets 3 of 37,000 waiting and expected `decoding`. It was added in ba5ea00 (2026-11-11), which did not change the phase table. Fix: expect `nearly-done`, with a one-line comment citing the spec. No code or behaviour change.

**Verify**
- Reproduced on unchanged main: decode suite 3 passed, 1 failed (Expected "decoding", Received "nearly-done"). After the fix: decode suite 4/4 passed.
- Unit tests 715/715 (unchanged), typecheck and build green.

**Not done, flagged: M3 (full e2e 38/38).**
- This Mac has no Playwright bundled browser (`ms-playwright` cache absent). Per the kit rules I did not run `playwright install`; I ran the suite in real Chrome (sandbox on) through a local config override that is not committed.
- The full run on this branch: 23 passed, 6 failed, 29 tests total. Main has 29 e2e tests; the 38 presumably include T05's new ones. The same 6 fail on unchanged main (baseline 22 passed, 7 failed, the 7th being the decode test), so none come from this fix:
  - catalogue (2) and ask (1): the only error is a console 404 for `/favicon.ico`. Real Chrome requests a favicon, the bundled headless shell does not, and the app has no favicon. This is from the environment.
  - financials (1) and price chart (2): the cost calculator never renders ("Writes per day" not found; URL lacks `writes=`). The run used a migrated copy of a stale run index (synced hours earlier) with no `.env`, so most likely data or env, not code. Not investigated further (out of T13 scope).
- **Next action (Orchestrator):** run the full e2e in the standard environment (bundled browser, live index), where T05 saw only the decode failure.
- Arkiv feedback: none (test-only change).

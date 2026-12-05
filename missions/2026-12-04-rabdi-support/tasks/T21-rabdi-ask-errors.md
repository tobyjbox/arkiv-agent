# T21 — Rabdi Ask paging, 429 and unreachable states (T06 Q7, Q8, Q9)

- **Persona:** coder2 (reassigned from coder, T18 done)
- **Model tier:** fast
- **Depends on:** — (QA findings from T06; base: main, current tip)
- **Workspace:** branch fix/rabdi-ask-errors, worktree ~/dev/worktrees/arkiv-agent-rabdi-ask-errors (from main; never push)

## Inputs
- T06 QA handoff (`tasks/T06-qa.md`, Handoff section, "Findings (reproduction)"): each finding below has its repro there
- Q7 (low): Rabdi Ask pages in 50s, spec says 100s (design/08 l.192, check 17); also note the 9.7 s second page
- Q8 (medium): 429 copy hard-coded in packages/ask/src/run-rabdi.ts:5: honour Retry-After, don't say "public" when keyed, show a countdown, keep Retry locked until the wait ends (design/08 check 20)
- Q9 (low): unreachable endpoint shows "fetch failed"; show "Can't reach Rabdi · Retry" (design/08 check 21)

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

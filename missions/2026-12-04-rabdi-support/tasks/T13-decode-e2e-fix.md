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
- [ ] Reproduce on main and find which side is wrong (test or phase rule), citing the spec
- [ ] Fix the wrong side only; no other change to decode behaviour
- [ ] Full e2e run on main green (38/38), unit tests unchanged

## Acceptance criteria
- [ ] pnpm test, typecheck, build green; e2e decode suite green; no behaviour change unless the spec says the code is wrong (then say so in the handoff)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff

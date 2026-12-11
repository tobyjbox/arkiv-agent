# T10 — Product: what "Sorbet browsable" means, as an acceptance checklist

- **Persona:** product_collab
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch docs/sorbet-acceptance, worktree ~/dev/worktrees/arkiv-agent-sorbet-acceptance (created by the orchestrator from main); push this branch only

## Inputs
- Owner outcome (A53, verbatim in the inbox item): Sorbet as a third environment to browse; slower or summary form is fine; "all the core features of the arkiv agent to work - especially the Arkiv Decode space universe view" (A52).
- `docs/sorbet-spike.md`, README.md, `docs/demo.md`, the app's routes.

## Milestones
- [x] List the core features (from the app as it is) and, for each, what "works on Sorbet" means in summary form, with the minimum the owner should see
- [x] Mark what may legitimately differ on Sorbet (no fees on seeded data, payloads fetched live, sampled views) and how the UI should say so
- [x] Write `docs/sorbet-acceptance.md`: a checklist QA (T04) can run against the local stack

## Acceptance criteria
- [x] Docs only; no code
- [x] No session IDs, emails or home paths in files or commits; use <session>

## Progress log
- 2026-12-10T18:03:29Z claimed by arkiv-agent_Product-Collab_claude-code_fable-5.2-med; all three milestones reached in one pass: `docs/sorbet-acceptance.md` written from README.md, docs/demo.md, docs/sorbet-spike.md, the app routes and board notes A51 to A53.
- 2026-12-10T18:03:44Z notification intent: T10 review, candidate c5ecb30; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified with ak-orch.sh thread); route ak-nudge.sh send --kind review (board: notify=nudge); state: not yet sent.
- 2026-12-10T18:04:02Z notification sent once: T10 review, candidate c5ecb30, board 1b30f48; ak-nudge.sh result status=queued, watcher=live, message 908EB714-3FAE-48CD-94C4-F47D3928FB20. Nudge queued; no delivery or acknowledgement evidence. Pickup is by the board.

## Handoff
- **Outcome:** review (ready for review; not accepted or merged).
- **What changed:** new `docs/sorbet-acceptance.md` (Draft). 54 checks in nine groups (network switching, sync, catalogue, dataset page, Ask, Decode, Insights, Financials, regressions), each `Must` or `Should`; a table of what may differ on Sorbet with proposed UI wording; six fail conditions; open questions.
- **Branch:** docs/sorbet-acceptance, candidate c5ecb30152fb12d478de66ee3d4107bbad10badb. Docs only; no code, no dependencies.
- **How to verify:** read the doc against README.md "What it is" and "Networks", docs/demo.md and docs/sorbet-spike.md; every Sorbet fact in section 2 is from the spike. `git diff main --stat` shows only the doc, this task file and the T10 board row.
- **Not run:** the checklist has not been run against a stack; there is no Sorbet build yet. No tests apply to a docs change.
- **Deviations and limits:**
  - Written before T08 (summary copy design) and T09 (UX copy) finished, so the checks state outcomes, not mechanisms. C2, D2, U4 and U7 may need a pass after T08 lands.
  - Thresholds C7 (5 s) and U10 (10 s) are proposals with no measurement behind them, marked [Speculation] and `Should`.
  - Open for the owner or orchestrator: whether Sorbet gets its own fee model (M3); whether Sorbet's explorer can run a dataset query (D8).
- **Next action owner:** orchestrator (review); then QA (T04) runs it once Sorbet is deployed locally.

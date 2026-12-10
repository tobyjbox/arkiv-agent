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
- [ ] Docs only; no code
- [ ] No session IDs, emails or home paths in files or commits; use <session>

## Progress log
- 2026-12-10T18:03:29Z claimed by arkiv-agent_Product-Collab_claude-code_fable-5.2-med; all three milestones reached in one pass: `docs/sorbet-acceptance.md` written from README.md, docs/demo.md, docs/sorbet-spike.md, the app routes and board notes A51 to A53.

## Handoff

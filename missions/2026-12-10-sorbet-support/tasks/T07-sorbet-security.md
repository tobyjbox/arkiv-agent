# T07 — Security: Sorbet endpoint, on-demand payloads, gzip limits

- **Persona:** security-whitehat
- **Model tier:** alt-frontier
- **Depends on:** T02 (pass 1 now on main); T06 (pass 2: payload fetch, gzip, profile loading)
- **Workspace:** branch sec/sorbet, worktree ~/dev/worktrees/arkiv-agent-sorbet-security (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [ ] Endpoint allowlist and env handling for Sorbet (no arbitrary URLs, key redaction)
- [ ] On-demand payload fetch: gzip decompression limits, size caps, content-type handling, XSS on rendered source
- [ ] Profile file loading: integrity and path handling
- [ ] Findings with severity in the handoff

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log

## Handoff

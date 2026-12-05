# ArkivAgent: rules for agents

These rules apply to every coding agent working in this repo (Claude Code, Codex, Cursor and others).
`CLAUDE.md` and `.cursor/rules/arkiv-feedback.mdc` point here; change the rules in this file only.

- **Arkiv feedback log (owner rule, 2026-12-04):** log every Arkiv friction, gap or improvement suggestion you hit (node, SDK, docs, hub, explorer) in `arkiv/arkiv-feedback.md` as you find it, in the same commit as the work that found it. Follow the entry format at the top of that file; append only, next free `F<nn>`. No keys, session IDs or personal paths.
- **No axe-core (owner rule, 2026-12-05):** never add `axe-core`, `@axe-core/playwright` or any other `@axe-core/*` package, as a dependency or dev dependency, and don't propose it. For accessibility or contrast checks, use what the repo already has (e.g. the theme token contrast tests). Any other new dependency still needs the owner's OK.
- **Publish hygiene guard (owner rule, 2026-12-04):** never write session IDs (`local_<uuid>`, chat or thread IDs), home paths (`/Users/...`), personal emails or keys into tracked files or commit messages; write `<session>` instead. This includes orchestrator `HANDOVER` lines in `MISSION_LOG.md` (the thread lives in the `ak-orch.sh` record, outside git). `.githooks/pre-push` blocks pushes that break this; enable it once per clone with `git config core.hooksPath .githooks`. Never bypass it (`--no-verify`) without the owner's explicit OK.

# ArkivAgent: rules for agents

These rules apply to every coding agent working in this repo (Claude Code, Codex, Cursor and others).
`CLAUDE.md` and `.cursor/rules/arkiv-feedback.mdc` point here; change the rules in this file only.

- **Arkiv feedback log (owner rule, 2026-12-04):** log every Arkiv friction, gap or improvement suggestion you hit (node, SDK, docs, hub, explorer) in `arkiv/arkiv-feedback.md` as you find it, in the same commit as the work that found it. Follow the entry format at the top of that file; append only, next free `F<nn>`. No keys, session IDs or personal paths.
- **No axe-core (owner rule, 2026-12-05):** never add `axe-core`, `@axe-core/playwright` or any other `@axe-core/*` package, as a dependency or dev dependency, and don't propose it. For accessibility or contrast checks, use what the repo already has (e.g. the theme token contrast tests). Any other new dependency still needs the owner's OK.
- **Publish hygiene guard (owner rule, 2026-12-04):** never write session IDs (`local_<uuid>`, chat or thread IDs), home paths (`/Users/...`), personal emails or keys into tracked files or commit messages; write `<session>` instead. This includes orchestrator `HANDOVER` lines in `MISSION_LOG.md` (the thread lives in the `ak-orch.sh` record, outside git). `.githooks/pre-push` blocks pushes that break this; enable it once per clone with `git config core.hooksPath .githooks`. Never bypass it (`--no-verify`) without the owner's explicit OK.

## Dependencies

Policy from the 2026-12-06 dependency review (owner gate A16). The settings live in `pnpm-workspace.yaml`.

- **Pins.** Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`) and the Arkiv SDK (`@arkiv-network/sdk` 0.8.1 and the `@arkiv-network/sdk-v1` alias) are exact versions. Caret ranges are fine elsewhere, because the release-age gate applies to them.
- **Never `pnpm update --latest` (or `-L`) for Prisma.** Bump Prisma on purpose: all three packages together, then run `prisma generate`, a migrate and the full gate.
- **The `sdk-v1` alias.** `"@arkiv-network/sdk-v1": "npm:@arkiv-network/sdk@1.0.1"` installs SDK 1.0.1 next to 0.8.1 under another name. Audit and outdated tools report it as `@arkiv-network/sdk`, so check both when you bump either one.
- **Release-age gate.** `minimumReleaseAge: 4320`: pnpm won't install a version until it is 3 days old. For an urgent security fix, add `name@version` to `minimumReleaseAgeExclude` in the same commit as the bump, with a comment giving the date to remove it, and remove it once the version is 3 days old.
- **Build scripts.** Only the packages in `allowBuilds` may run install scripts. With `strictDepBuilds: true`, a new build script fails the install. Add a package to `allowBuilds` only with the owner's OK.
- **Trust.** `trustPolicy: no-downgrade` refuses a version published with weaker trust evidence than an earlier one. `blockExoticSubdeps: true` refuses git or tarball dependencies below the top level. `trustPolicyExclude` lists exact versions only, each with a reason, and only with the owner's OK.
- **Store.** The pnpm store lives outside the repo (pnpm's default). Never set `storeDir` inside the checkout. `.pnpm-store/` is gitignored, and the root `vitest.config.ts` excludes it.
- **Gate.** Run `pnpm deps:audit` (a frozen-lockfile install, then `pnpm audit --prod`) with the other checks before handing off any change to dependencies or the lockfile.

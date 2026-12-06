# T01 — Dependency inventory

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch docs/deps-inventory, worktree ~/dev/worktrees/arkiv-agent-deps-inventory (never push)

## Inputs
- PLAN.md Research section (audit on c875af4: 8 advisories; ~410 resolved packages; allowBuilds list; postcss override; npm alias `@arkiv-network/sdk-v1`)
- `pnpm-lock.yaml`, every `package.json`, `pnpm-workspace.yaml`; `pnpm why`, `pnpm list -r --depth Infinity --json`, `pnpm audit --json`, `pnpm licenses list` (read-only commands; registry metadata via `pnpm view` is fine)

## Milestones
- [x] Direct dependencies per workspace package: name, range, resolved version, latest version, runtime / dev / build-only, why we use it (one line), where it's imported
- [x] Transitive: count per direct dependency; duplicate versions of the same package; every package with an install or lifecycle script (and whether allowBuilds permits it); deprecated packages; licences that aren't MIT/ISC/BSD/Apache (list them)
- [x] Risk signals per direct dependency: last publish date, release age of the pinned version, maintainer count, weekly downloads (if cheap); the npm alias; native binaries (better-sqlite3, prisma engines, sharp, esbuild)
- [x] The 8 current advisories mapped to their dependency paths (`pnpm why`), with the lowest fixed version and whether a fix exists within our current major ranges
- [x] Output: `docs/security/deps-inventory.md` (tables, plus a short how-to-regenerate section with the exact commands). No code or config changes

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log
- 2026-12-06T12:15Z claimed (coder_claude-code_opus-5.5-med). The worktree has no node_modules; read-only pnpm commands were run in the main checkout, whose lockfile and manifests are byte-identical to a8e21c6.
- 2026-12-06T12:22Z inventory written, a505829. Arkiv feedback F17 added (the SDK package.json has no licence field).
- 2026-12-06T12:22Z review 3/3: candidate a505829, board 0b871e9.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 0b871e9). Result: queued, watcher live, message E718923B; pickup via the board.

## Handoff

**What changed** (branch docs/deps-inventory, commit a505829): docs only, no code or config.
- `docs/security/deps-inventory.md` (new), with these sections:
  1. Direct dependencies: range, resolved, latest, kind, why, where imported.
  2. Transitive dependencies: count per direct dependency; 21 duplicate names (13 are the lightningcss family); install scripts against `allowBuilds`; native binary families; 1 deprecated package (prebuild-install via better-sqlite3); 13 non-permissive licences plus 2 undeclared.
  3. Risk signals from the registry and npm downloads.
  4. The 8 advisories with paths, fixed versions and whether the fix fits our current ranges.
  5. Policy as found.
  6. How to regenerate, with the commands.
- `arkiv/arkiv-feedback.md`: F17. `@arkiv-network/sdk` ships an MIT LICENSE.md, but its `package.json` has no `license` field.

**Key findings for the next tasks**
- next (3 moderate): 15.5.29 fits `^15.5.28`; `pnpm update next` fixes it.
- cross-spawn (1 critical, 2 high; Windows only, on the Prisma CLI path): foreground-child asks for `^7.0.6`, so a refresh to 7.1.2 fixes it.
- ws (1 high): viem 2.57.13 pins ws to exactly 8.21.0; viem 2.58.10 (inside `^2.57.13`) pins 8.23.1, so updating viem fixes it.
- effect (1 high): every @prisma/config 7.x release pins effect 3.20.0 exactly, so there is no fix within ranges. The options are an `overrides` entry `effect: ^3.22.1` or Prisma 8, which is only an RC.
- `prisma` is a peer of `@prisma/client` (autoInstallPeers), so its 174-package CLI tree, including Studio, `@prisma/dev` and postgres, is in the runtime install.
- `allowBuilds: sharp` is unused (sharp 0.35 has no install script).
- `tsx` is a devDependency but runs the indexer (`pnpm index`).
- `prisma`'s `latest` dist-tag is 8.0.0-rc.40.

**Gate:** docs-only change, so no test, typecheck, build or e2e run: nothing they check was touched. Hygiene grep is clean (no session ids, home paths or emails). No dependency added, nothing installed, no `playwright install`.

**How to verify:** spot-check against `pnpm audit --json`, `pnpm licenses list` and `npm view <pkg> time dist-tags maintainers` (see the doc's last section).

**Deviations, flagged**
1. Data was gathered in the main checkout, which had an identical lockfile and installed tree, because the task worktree has no `node_modules` and installing there would run lifecycle scripts.
2. Licences of other-platform binaries (102 lockfile entries not installed here) weren't read; they're assumed to match their installed siblings.
3. Transitive counts come from my own lockfile closure (including optional platform packages), not from `pnpm why`, so they overlap across direct dependencies.

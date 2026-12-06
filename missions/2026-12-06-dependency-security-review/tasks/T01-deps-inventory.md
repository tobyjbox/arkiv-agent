# T01 — Dependency inventory

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch docs/deps-inventory, worktree ~/dev/worktrees/arkiv-agent-deps-inventory (never push)

## Inputs
- PLAN.md Research section (audit on c875af4: 8 advisories; ~410 resolved packages; allowBuilds list; postcss override; npm alias `@arkiv-network/sdk-v1`)
- `pnpm-lock.yaml`, every `package.json`, `pnpm-workspace.yaml`; `pnpm why`, `pnpm list -r --depth Infinity --json`, `pnpm audit --json`, `pnpm licenses list` (read-only commands; registry metadata via `pnpm view` is fine)

## Milestones
- [ ] Direct dependencies per workspace package: name, range, resolved version, latest version, runtime / dev / build-only, why we use it (one line), where it's imported
- [ ] Transitive: count per direct dependency; duplicate versions of the same package; every package with an install or lifecycle script (and whether allowBuilds permits it); deprecated packages; licences that aren't MIT/ISC/BSD/Apache (list them)
- [ ] Risk signals per direct dependency: last publish date, release age of the pinned version, maintainer count, weekly downloads (if cheap); the npm alias; native binaries (better-sqlite3, prisma engines, sharp, esbuild)
- [ ] The 8 current advisories mapped to their dependency paths (`pnpm why`), with the lowest fixed version and whether a fix exists within our current major ranges
- [ ] Output: `docs/security/deps-inventory.md` (tables, plus a short how-to-regenerate section with the exact commands). No code or config changes

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

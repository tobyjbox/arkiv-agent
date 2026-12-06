# T03 — Apply approved upgrades

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T02 and the owner gate (scope comes from the gate decision, recorded as a PLAN amendment)
- **Workspace:** branch to be named at dispatch

## Amendments
- 2026-12-06T12:27:25Z Owner gate (A16, "all the recommendations"): scope is T02 Handoff section C option 1: `pnpm update next viem cross-spawn` (in range; next >= 15.5.29, viem 2.58.x with ws 8.23.1, cross-spawn >= 7.1.1) plus `overrides: effect: ^3.22.1` in pnpm-workspace.yaml. Check `prisma generate` and `prisma migrate deploy` on a copied DB after the effect override; re-run the Tiramisu byte-identical client test (viem minor). Never `pnpm update --latest` (Prisma latest is an 8.0 RC). Runs before T04 so the refresh isn't held by the release-age gate. Branch fix/dep-upgrades, worktree ~/dev/worktrees/arkiv-agent-dep-upgrades.

## Milestones
- [ ] Upgrades and overrides exactly as approved at the gate; lockfile regenerated
- [ ] `pnpm audit` clean, or each remaining advisory accepted in writing in docs/security/deps-inventory.md with its reachability reason
- [ ] Gate green (unit, typecheck, build) and e2e no worse than main

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

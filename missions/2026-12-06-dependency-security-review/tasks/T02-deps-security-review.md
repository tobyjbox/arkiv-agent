# T02 — Dependency security review

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T01
- **Workspace:** read-only review of main after T01 merges (findings in Handoff; no code changes)

## Milestones
- [ ] Each of the 8 advisories: exposed or not, and whether the vulnerable code is reachable in our runtime or tooling (next image optimizer and Edge runtime use, fetch forwarding; ws via viem WebSocket transport, which we may not use; cross-spawn on Windows only; effect in the prisma CLI only), with evidence
- [ ] Supply-chain posture: allowBuilds and lifecycle scripts, lockfile integrity, caret ranges vs exact pins, pnpm 11 settings (minimumReleaseAge, trust and exotic-subdependency settings), the npm alias, `.pnpm-store/` inside the repo, Playwright browser channel, secrets reachable by dependencies at runtime (.env, Anthropic and Rabdi keys)
- [ ] Ranked findings (severity, confidence), each with a recommended fix, its cost and risk, and whether it needs an upgrade, an override or a policy change; options laid out for the owner gate

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

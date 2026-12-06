# T04 — Apply approved dependency policy

- **Persona:** coder (reassigned from coder2, which is on T11 then T08)
- **Model tier:** fast
- **Depends on:** T03 (owner gate passed)
- **Workspace:** branch chore/dependency-policy, worktree ~/dev/worktrees/arkiv-agent-dependency-policy (never push)

## Amendments
- 2026-12-06T12:27:25Z Owner gate (A16, "all the recommendations"): scope is T02 Handoff section C option 2: M1 `minimumReleaseAge: 4320` (3 days) with `minimumReleaseAgeExclude` documented for urgent fixes; L1 store out of the repo, `.pnpm-store/` in .gitignore and excluded from vitest; L2 drop `sharp` from allowBuilds and set `strictDepBuilds: true`; I1 `pnpm install --frozen-lockfile` and `pnpm audit --prod` in the gate (script); I3 set `trustPolicy: no-downgrade` and `blockExoticSubdeps: true` after confirming pnpm 11.1.2 defaults; `images: { unoptimized: true }` in next.config; AGENTS.md and README Dependencies section (exact pins for Prisma and both SDKs, caret elsewhere under the age gate, the sdk-v1 alias, never --latest for Prisma). M2: suggest an Anthropic key spend cap to the owner in the Handoff (owner action, not code).
- 2026-12-06T12:27:25Z Owner question "why do we need cross-spawn at all?": it comes only from the Prisma CLI (prisma 7.10.1 > @prisma/dev 0.24.17 > foreground-child > cross-spawn). We use the CLI for `prisma generate` (build and postinstall) and `migrate deploy`; @prisma/dev is Prisma's local Postgres dev server, which we don't use (SQLite). Added milestone: find out whether the Prisma CLI tree (including @prisma/dev and cross-spawn) can stay out of the runtime install, without stubbing or patching packages; report options and cost, apply only a low-risk one, else write it up for the owner.

- 2026-12-06T12:48:05Z T03 merged (a8e951b): API responses are now plain JSON (Next 15.5.29 strips Content-Encoding from route handlers). Keep that in mind for `images.unoptimized` and any next.config change; do not reintroduce manual gzip.

## Milestones
- [ ] pnpm-workspace.yaml settings and pinning rule as approved
- [ ] `.pnpm-store/` moved out of the repo or ignored, and excluded from vitest discovery
- [ ] Prisma CLI tree out of the runtime install (see Amendments): options, cost, applied only if low risk
- [ ] An audit script (e.g. `pnpm deps:audit`) and a Dependencies section in AGENTS.md and README

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log

## Handoff

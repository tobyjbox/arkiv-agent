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
- [x] pnpm-workspace.yaml settings and pinning rule as approved
- [x] `.pnpm-store/` moved out of the repo or ignored, and excluded from vitest discovery
- [x] Prisma CLI tree out of the runtime install (see Amendments): options, cost, applied only if low risk
- [x] An audit script (e.g. `pnpm deps:audit`) and a Dependencies section in AGENTS.md and README

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log
- 2026-12-06T12:51Z claimed (coder_claude-code_opus-5.5-med); branch fast-forwarded to main after T12 merged (e3ae68d).
- 2026-12-06T13:05Z pnpm 11.1.2 defaults confirmed from its bundled config: minimum-release-age 1440 (1 day), strict-dep-builds true, block-exotic-subdeps true, trust-policy unset (off).
- 2026-12-06T13:20Z implementation 3f8a163; gate green apart from known e2e baseline failures and one T12 test flake (see Handoff).
- 2026-12-06T12:57Z review 3/3: candidate 9e09bbc, board 50ddfe5.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 50ddfe5). Result: queued, watcher live, message 6912D926; pickup via the board.

## Handoff

**What changed** (branch chore/dependency-policy, commit 3f8a163)
- `pnpm-workspace.yaml`:
  - M1: `minimumReleaseAge: 4320`. `minimumReleaseAgeExclude` lists `viem@2.58.10` (the T03 bump, published 2026-12-04); remove it after 2026-12-07. Without it the install fails today.
  - L2: `sharp` is removed from allowBuilds, and `strictDepBuilds: true` is set.
  - I3: `trustPolicy: no-downgrade` and `blockExoticSubdeps: true`. pnpm 11.1.2 defaults: release age 1 day, strictDepBuilds and blockExoticSubdeps already on, trustPolicy off. All are now set explicitly.
  - Every exclusion is an exact `name@version` with a comment.
- Exact pins: `@arkiv-network/sdk` `~0.8.1` became `0.8.1` in core, ask, catalogue and indexer (lockfile specifiers only). Prisma and the sdk-v1 alias were already exact.
- I1: `pnpm deps:audit` runs `pnpm install --frozen-lockfile && pnpm audit --prod`. Result: "No known vulnerabilities found".
- L1:
  - `.pnpm-store/` is in .gitignore.
  - The new root `vitest.config.ts` adds `**/.pnpm-store/**` to Vitest's default excludes. Same 877 tests with and without it.
  - The store is already outside the repo (pnpm's default user store), so no `storeDir` is set.
  - The main checkout still has a stray, untracked 8 KB `.pnpm-store/`. Deleting it is for the Orchestrator or the owner.
- `apps/arkiv-agent/next.config.ts`: `images: { unoptimized: true }`. No gzip anywhere.
- AGENTS.md "Dependencies" section (pins, never `--latest` for Prisma, the sdk-v1 alias, age gate and urgent-fix exclude, build scripts, trust, store, gate). README: a short Safety > Dependencies subsection and a `pnpm deps:audit` row in Commands.

**Owner decision needed: trust downgrades.** `trustPolicy: no-downgrade` refused two locked versions, so each is excluded by exact version for now:
1. `prisma@7.10.1`, the CLI, a devDependency used for generate and migrate. 7.10.0 and 7.10.1 were published by `prismabot` with no provenance. Every earlier 7.x, and `@prisma/client`, `@prisma/engines` and `@prisma/adapter-better-sqlite3` 7.10.1 (same day), have GitHub Actions trusted publishing with attestations. This is probably a Prisma release-pipeline change, but it is exactly the signal the policy exists for. Options:
   - (a) keep the exclusion and ask Prisma;
   - (b) step the CLI down to 7.9.1 (trusted; a client/CLI version mismatch, so needs a generate and migrate check);
   - (c) wait for a trusted 7.10.x or 7.11.
2. `undici-types@6.21.0`, types-only via `@types/node`, published 2024 before the package moved to trusted publishing. Very likely a false positive of pnpm's date-based check. Recommend keeping the exclusion.

**Prisma CLI out of the runtime install: investigated, nothing applied.**
- `prisma` is already a devDependency of `@arkiv-agent/db`, and the built server loads none of it (T02).
- `@prisma/client` declares an optional peer `prisma: *`. Because the CLI is installed in the same package, pnpm wires it in, so `pnpm why cross-spawn --prod` and `pnpm audit --prod` still see the CLI tree (`@prisma/dev`, `@prisma/config`, `effect`, `cross-spawn`). For auditing that is conservative.
- Options:
  - (a) Status quo, no cost: the CLI is on disk, never loaded at runtime, and covered by the audit.
  - (b) Build, then a prod-only install (`pnpm install --prod --ignore-scripts`, or `pnpm deploy --prod` for the app) with a pre-generated client. Cost: medium. The generated client is gitignored and made in `postinstall`, so the run step would need it built in, and `migrate deploy` would need the CLI somewhere else.
  - (c) Stop pnpm wiring the optional peer (`peerDependencyRules` or `packageExtensions`). The CLI stays on disk and audits get less honest, so not recommended.
- Recommendation: (a) for now; (b) only if the app is ever deployed outside this checkout.

**M2 (owner action, no code):** set a monthly spend cap on the Anthropic API key used for Ask Arkiv and summaries, in the Anthropic console (Limits), so a leaked key or a runaway loop has a ceiling.

**Gate:**
- frozen install and `audit --prod` clean;
- unit 877 (88 files);
- typecheck and build green.
- E2e full run: 67 passed, 3 failed.
  - Two are the known baseline failures: `decode.e2e.ts:52` and `price-chart.e2e.ts:30`.
  - The third is `colour-key.e2e.ts:16` (T12, mine). Under full-suite load the caption locator briefly matched two elements (strict mode). It passes 6/6 alone (`--repeat-each=3`). It's a test flake unrelated to T04; follow-up: make `projectCount` in `e2e/colour-key.e2e.ts` pick the visible caption.

**Deviations, flagged**
1. Exclusions are needed on day one: `viem@2.58.10` for the age gate (T02 predicted it), and the two trust excludes above.
2. The SDK pin changed `~0.8.1` to `0.8.1`. T02 had called it exact.

# T06 — Security re-check

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T03, T04
- **Workspace:** read-only review of main after both merge

## Milestones
- [x] Each T02 finding verified fixed or accepted as decided at the gate
- [x] Final `pnpm audit` and lockfile diff: no package, install script or registry source beyond what was approved

## Acceptance criteria (all tasks)
- [x] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`

## Progress log
- 2026-12-06 claimed; re-checked main (T03 a8e951b, T04 d98605d) against the T02 baseline 9295ead; read-only; 2/2.

## Handoff
**Verdict: PASS.** Every T02 finding is fixed or is a recorded owner action. `pnpm audit` and `pnpm audit --prod` on main: no known vulnerabilities. The lockfile diff (9295ead..main) contains only the approved bumps. Read-only; nothing installed.

**Findings vs T02**
| T02 item | Status | Evidence |
|---|---|---|
| next ×3 | fixed | next 15.5.29 (+ `@next/env`, `@next/swc-*` same version) |
| cross-spawn ×3 | fixed | 7.1.2 |
| ws | fixed | ws 8.23.1 via viem 2.58.10 (ox 0.14.59 → 0.14.67 moves with it) |
| effect | fixed (override) | `overrides: effect: ^3.22.1` → 3.22.6; gate green incl. build |
| images | fixed | `images: { unoptimized: true }` |
| M1 release age | fixed | `minimumReleaseAge: 4320`; one dated exclusion `viem@2.58.10` (remove after 2026-12-07) |
| M2 secrets reach | owner action open | Anthropic key spend cap (T04 handoff); no code change needed |
| L1 `.pnpm-store` | fixed | gitignored, vitest excludes it, AGENTS.md forbids an in-repo `storeDir`. The old store directory is still on disk in the main checkout (ignored, harmless); deleting it is Toby's call. |
| L2 allowBuilds | fixed | `sharp` removed; `strictDepBuilds: true` |
| I1 gate | fixed | `pnpm deps:audit` = frozen install + `audit --prod` |
| I2 alias | fixed | documented in AGENTS.md "Dependencies"; SDK 0.8.1 now exact |
| I3 trust | fixed | `trustPolicy: no-downgrade`, `blockExoticSubdeps: true` set explicitly |

**Lockfile diff check:** no package added beyond the bumped versions above; no new names; no tarball, git or GitHub sources (0 lines); `allowBuilds` only shrank; no new install scripts (`strictDepBuilds` would fail the install otherwise).

**New, for the owner**
- **N1 (Low, decision pending): `trustPolicyExclude: prisma@7.10.1`.** `prisma` is in `allowBuilds` (preinstall), and 7.10.1 has no provenance, so this exclusion lets a no-provenance package run an install script. Risk is bounded: exact version, already installed and 52 days old, from Prisma's own publisher. **Recommend accepting it**, and re-checking provenance at the next Prisma bump. `undici-types@6.21.0` is types-only, so accept that too.
- **N2 (Info): T03 dropped app-side gzip in `lib/json.ts`.** Next 15.5.29 strips `Content-Encoding`. No security downside; it removes a compression path. Only size/performance changes (already flagged to the owner).
- **Follow-up:** remove the `viem@2.58.10` age-gate exclusion after 2026-12-07.

No Arkiv friction found in this re-check.

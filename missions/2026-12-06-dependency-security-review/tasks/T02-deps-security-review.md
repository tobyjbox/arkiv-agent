# T02 — Dependency security review

- **Persona:** security_whitehat
- **Model tier:** alt-frontier
- **Depends on:** T01
- **Workspace:** read-only review of main after T01 merges (findings in Handoff; no code changes)

## Milestones
- [x] Each of the 8 advisories: exposed or not, and whether the vulnerable code is reachable in our runtime or tooling (next image optimizer and Edge runtime use, fetch forwarding; ws via viem WebSocket transport, which we may not use; cross-spawn on Windows only; effect in the prisma CLI only), with evidence
- [x] Supply-chain posture: allowBuilds and lifecycle scripts, lockfile integrity, caret ranges vs exact pins, pnpm 11 settings (minimumReleaseAge, trust and exotic-subdependency settings), the npm alias, `.pnpm-store/` inside the repo, Playwright browser channel, secrets reachable by dependencies at runtime (.env, Anthropic and Rabdi keys)
- [x] Ranked findings (severity, confidence), each with a recommended fix, its cost and risk, and whether it needs an upgrade, an override or a policy change; options laid out for the owner gate

## Acceptance criteria (all tasks)
- [x] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`

## Progress log
- 2026-12-06 claimed; reviewed main at 9295ead with the installed tree and built `.next`; read-only, nothing installed or upgraded; 3/3. F18 added.

## Handoff
**Verdict:** none of the 8 advisories is reachable in how we run today, and all but `effect` are fixed by in-range updates. The real dependency risk is supply chain: no release-age gate on caret ranges, with runtime code that can read our API keys. Reviewed main at 9295ead, with `node_modules` and the built `.next` from the current lockfile. Read-only.

### A. Advisories: exposure and reachability
| Advisory | Exposed? | Reachable? Evidence | Fix | Cost / risk |
|---|---|---|---|---|
| next GHSA-7qx7 (image optimizer SVG bypass) | yes (15.5.28) | **Not today.** `/_next/image` is on by default, but we use no `next/image`, have no `public/` dir and no `images.remotePatterns`, so there is no source image to optimise. Note: the middleware matcher skips `_next/image`, so the host allow-list doesn't cover it. | `pnpm update next` → 15.5.29 (in `^15.5.28`). Also set `images: { unoptimized: true }`, since we don't use it. | trivial / low (patch release) |
| next GHSA-f3mh (Edge HttpOnly cookie exposure) | yes | **Component in use, nothing to leak.** Our middleware runs on Edge (`middleware-manifest.json`), but the app sets no HttpOnly cookies: only `network` and theme, both set client-side and non-secret. | same update | trivial |
| next GHSA-pc58 (cross-client response injection, self-hosted) | yes | **Plausible in principle** for any `next start`. We serve one local user behind a host allow-list, so cross-client mixing has little to mix. This is the one worth not leaving. | same update | trivial |
| cross-spawn ×3 (1 critical, 2 high) | yes (7.0.6) | **No.** Windows only, and only in the Prisma CLI's dev path (`@prisma/dev > foreground-child`). Not in the server bundle; we run macOS. | lockfile refresh: `pnpm update cross-spawn` → ≥7.1.1 (in range) | trivial |
| ws GHSA-37g9 (pong DoS) | yes (8.21.0) | **No.** We never build a WebSocket transport: every client uses `http()` (`core/src/client.ts`). `wsUrl` is only chain metadata, and there's no `ws`/`isows` in the `.next/server` output. | `pnpm update viem` → 2.58.x, which pins ws 8.23.1 (in `^2.57.13`) | low; re-run the Tiramisu byte-identical client test (viem minor) |
| effect GHSA-7589 (ReDoS) | yes (3.20.0) | **No.** Only `prisma > @prisma/config`, used by the CLI at generate/migrate on our own schema. `@prisma/client` runtime doesn't depend on it, and the built server has no `@prisma/config`. | **Option a:** `overrides: effect: ^3.22.1` (same major). **Option b:** accept in writing until Prisma 8 is stable. | a: low cost, small risk that Prisma's exact pin was deliberate (check `prisma generate` + migrate). b: zero cost. **Recommend a.** |

### B. Supply-chain findings (ranked)
- **M1 (Medium, confidence high): no release-age gate on caret ranges.** Most ranges are caret, and there's no `minimumReleaseAge`, so any lockfile refresh (including the one A needs) takes whatever was published minutes ago. That's how recent npm account-takeover worms spread. `allowBuilds` stops install scripts, but not runtime code: anything bundled into the server or indexer can read our keys (see M2). Fix: set `minimumReleaseAge: 4320` (3 days) in `pnpm-workspace.yaml`, with `minimumReleaseAgeExclude` for a named urgent fix. Cost: trivial. Risk: security patches wait 3 days unless excluded. Policy change.
- **M2 (Medium as impact, not a bug): every runtime dependency can read our secrets.** `packages/db/src/path.ts` runs `process.loadEnvFile(.env)` into `process.env` in the Next server and the indexer, so `ANTHROPIC_API_KEY` and the Rabdi key are readable by any of the ~250 production packages. That's normal for Node; the mitigation is M1 plus a small runtime surface. Optional: give the Anthropic key a spend cap at the provider. Policy, no code change needed.
- **L1 (Low): `.pnpm-store/` inside the main checkout, not git-ignored.** It shows as `?? .pnpm-store/`, so one `git add -A` stages the whole package store, and the pre-push guard checks secrets, not size. Vitest also runs third-party packages' own test files from it, which runs code we never chose to run. Fix: `storeDir` outside the repo (or pnpm's default), add `.pnpm-store/` to `.gitignore`, and exclude it in the vitest config. Trivial. (T04 scope.)
- **L2 (Low): `allowBuilds` has an unused `sharp: true`.** sharp 0.35 has no install script, so a future sharp release that adds one would run without review. Remove it. Also turn on `strictDepBuilds` (a new unapproved build script fails install instead of being silently skipped), after checking pnpm 11's default. Trivial.
- **L3 (Low, accepted): install-time binary downloads outside the lockfile.** `@prisma/engines` postinstall and better-sqlite3 `prebuild-install` fetch binaries over HTTPS, so lockfile integrity doesn't cover them. Accept; keep both exact-pinned (Prisma is).
- **I1: lockfile is healthy.** v9, 409 `sha512` integrity entries, no tarball, git or GitHub sources. Add `pnpm install --frozen-lockfile` and `pnpm audit --prod` to the gate (T04).
- **I2: the npm alias.** `sdk-v1` → `@arkiv-network/sdk@1.0.1` is exact-pinned and has npm provenance (so does 0.8.1); its only dependency is `viem` as a `^2` peer. Risk is only tool blindness; document it in the AGENTS.md Dependencies section. Arkiv F18 logged.
- **I3: pnpm 11 trust settings.** `trustPolicy`, `blockExoticSubdeps` and `strictDepBuilds` are not set in the repo. Their pnpm 11.1.2 defaults weren't verified here; T04 should confirm them and set them explicitly (`trustPolicy: no-downgrade`, `blockExoticSubdeps: true`).
- **I4: Playwright is fine.** `channel: "chrome"` with `chromiumSandbox: true` uses the system Chrome, with no browser download.
- **I5: never `pnpm update --latest` for Prisma.** Its `latest` tag is 8.0.0-rc.40.

### C. Options for the owner gate
1. **Upgrades (T03), recommended:** `pnpm update next viem cross-spawn` (all in range), plus `overrides: effect: ^3.22.1`. Expected result: `pnpm audit` clean. Run before M1 lands, or exclude these from the age gate.
2. **Policy (T04), recommended:** M1 (`minimumReleaseAge` 3 days), L1 (store out of repo, gitignore, vitest exclude), L2 (remove `sharp`, `strictDepBuilds`), I1 (frozen lockfile + `audit --prod` in the gate), I3 (explicit trust settings), `images.unoptimized: true`, and a Dependencies section in AGENTS.md (exact pins for Prisma and the SDKs; caret elsewhere is OK under the age gate).
3. **Minimal alternative:** only the in-range updates, accept `effect` in writing, defer policy. Not recommended, since M1 is the largest real risk.

**Not checked:** pnpm 11 default values of the trust settings (I3), and the contents of upstream install scripts (only what they declare). No new dependency was added, and nothing was installed.

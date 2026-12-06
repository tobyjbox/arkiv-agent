# Dependency inventory

Snapshot of every third-party package ArkivAgent installs, taken on 2026-12-06 from `main` at `a8e21c6`, with the same lockfile as `c875af4`.
It is input for the dependency security review (mission 2026-12-06-dependency-security-review). This file makes no changes and recommends none: later tasks decide.

**At a glance**

- 409 resolved packages (388 distinct names) from 27 distinct direct dependencies, across 11 workspace packages. Toolchain: `packageManager` is pnpm@11.1.2, and Node is >=22.10.
- `pnpm audit` reports **8 advisories (1 critical, 4 high, 3 moderate)** in 4 packages: `next`, `cross-spawn`, `ws` and `effect`.
  - Inside our current major ranges, `next`, `cross-spawn` and `ws` can be fixed by a lockfile refresh (`ws` through a newer `viem`).
  - `effect` cannot. Every Prisma 7.x release pins `effect` 3.20.0 exactly.
- 4 packages run install lifecycle scripts, all allowed by `allowBuilds`. A fifth `allowBuilds` entry, `sharp`, has no script in the pinned version.
- 1 deprecated package: `prebuild-install`, through `better-sqlite3`.
- 13 installed packages have licences outside MIT/ISC/BSD/Apache-2.0, and 2 (both Arkiv SDK versions) declare none.
- Policy today:
  - Ranges are mostly caret.
  - No `minimumReleaseAge` and no exact-pin policy.
  - The gate has no audit step.
  - One override: `postcss: ^8.5.23`.

## 1. Direct dependencies

Kinds:
- **runtime**: loaded by the web app or the indexer when they run.
- **build**: used by `next build` or `prisma generate`.
- **dev**: tests, types and tooling.

Workspace links (`@arkiv-agent/*`, `workspace:*`) are left out. "Latest" is the registry's `latest` dist-tag on 2026-12-06.

| Package | Declared in | Range | Resolved | Latest | Kind | Why we use it | Imported from |
|---|---|---|---|---|---|---|---|
| next | apps/arkiv-agent | ^15.5.28 | 15.5.28 | 16.5.0 | runtime | Web framework (App Router, server and client components) | 16 files: app, components, lib, `middleware.ts`, `next.config.ts` |
| react | apps/arkiv-agent | ^19.1.10 | 19.3.1 | 19.3.1 | runtime | UI library | 43 files: app, components |
| react-dom | apps/arkiv-agent | ^19.1.10 | 19.3.1 | 19.3.1 | runtime | React renderer (used by Next, never imported directly) | none |
| three | apps/arkiv-agent | ^0.187.0 | 0.187.0 | 0.187.0 | runtime | 3D scene for the Decode map | 4 files: components/decode |
| 3d-force-graph | apps/arkiv-agent | ^1.80.2 | 1.80.2 | 1.80.3 | runtime | Force-directed 3D graph on top of three | `components/decode/graph-3d.tsx` |
| lucide-react | apps/arkiv-agent | ^1.63.0 | 1.63.0 | 1.88.0 | runtime | Icons | 25 files: components, one page |
| zod | apps/arkiv-agent, packages/ask, catalogue, core | ^4.6.7 | 4.6.7 | 4.6.7 | runtime | Validation of API input, LLM output and config | 7 files: app/api, ask, catalogue, core |
| @fontsource-variable/inter | apps/arkiv-agent | ^5.3.0 | 5.3.0 | 5.3.0 | build | Inter font file, bundled by `next/font/local` | `app/layout.tsx` (file path, not an import) |
| @fontsource-variable/jetbrains-mono | apps/arkiv-agent | ^5.3.0 | 5.3.0 | 5.3.0 | build | JetBrains Mono font file, bundled by `next/font/local` | `app/layout.tsx` (file path) |
| better-sqlite3 | apps/arkiv-agent, packages/db | ^12.11.1 | 12.11.1 | 13.2.0 | runtime (native) | SQLite driver for the local index | 8 files: packages/db |
| @prisma/adapter-better-sqlite3 | apps/arkiv-agent, packages/db | 7.10.1 (exact) | 7.10.1 | 7.10.1 | runtime | Prisma driver adapter for better-sqlite3 | `packages/db/src/prisma.ts` |
| @prisma/client | packages/db | 7.10.1 (exact) | 7.10.1 | 7.10.1 | runtime | Prisma runtime. The generated client (`packages/db/src/generated`, gitignored) imports `@prisma/client/runtime/*` | generated client only |
| @anthropic-ai/sdk | packages/ask, catalogue | ^1.3.0 | 1.3.0 | 1.17.0 | runtime | Claude API for Ask and catalogue descriptions | `packages/ask/src/claude.ts`, 1 file in catalogue |
| @arkiv-network/sdk | packages/ask, catalogue, core, indexer | ~0.8.1 | 0.8.1 | 1.0.1 | runtime | Arkiv SDK for Tiramisu (query builders, chain definitions) | 13 files in packages, 3 in `scripts/spike` |
| @arkiv-network/sdk-v1 | packages/core | `npm:@arkiv-network/sdk@1.0.1` (alias) | 1.0.1 | 1.0.1 | runtime | Arkiv SDK 1.x for Rabdi, side by side with 0.8.1 (F03) | `packages/core/src/client.ts` |
| viem | packages/core, indexer | ^2.57.13 | 2.57.13 | 2.58.10 | runtime | Ethereum JSON-RPC client and ABI decoding for the indexer | 29 files: mostly indexer, plus core, catalogue and 2 spikes |
| prisma | packages/db | 7.10.1 (exact) | 7.10.1 | 8.0.0-rc.40 (the `latest` tag points at a release candidate; `prev` is 7.10.1) | build (CLI) | `prisma generate`, run by `packages/db` `postinstall` and `build` | `package.json` scripts |
| tsx | packages/ask, catalogue, indexer | ^4.23.15 | 4.23.15 | 4.23.15 | dev, but **runtime for the indexer** | TypeScript runner. `pnpm index` (indexer `start`) runs through it | `package.json` scripts |
| typescript | root | ^5.9.3 | 5.9.3 | 7.0.2 | dev | Type checking | — |
| vitest | root | ^5.0.5 | 5.0.5 | 5.1.2 | dev | Unit tests | — |
| @types/node | root | ^22.20.5 | 22.20.5 | 26.6.11 | dev | Node types (kept at 22, matching `engines`) | — |
| @playwright/test | apps/arkiv-agent | ^1.64.1 | 1.64.1 | 1.65.2 | dev | E2e tests | — |
| tailwindcss | apps/arkiv-agent | ^4.3.3 | 4.3.3 | 4.3.5 | build | CSS framework | — |
| @tailwindcss/postcss | apps/arkiv-agent | ^4.3.3 | 4.3.3 | 4.3.5 | build | Tailwind PostCSS plugin used by `next build` | — |
| @types/react, @types/react-dom | apps/arkiv-agent | ^19.3.0 | 19.3.0, 19.3.0 | 19.3.3, 19.3.0 | dev | Types | — |
| @types/three | apps/arkiv-agent | ^0.187.0 | 0.187.0 | 0.187.0 | dev | Types | — |
| @types/better-sqlite3 | apps/arkiv-agent, packages/db | ^9.6.0 | 9.6.0 | 9.6.0 | dev | Types | — |

**Notes**

- `prisma` is a devDependency of `packages/db`. It is also a peer of `@prisma/client`, and `autoInstallPeers` is on, so the whole Prisma CLI tree is part of the runtime install. That tree has 174 transitive packages, among them Prisma Studio, `@prisma/dev` and `postgres`. This is where 4 of the 8 advisories come from.
- Majors available beyond our ranges: next 16, better-sqlite3 13, typescript 7, @arkiv-network/sdk 1 (already aliased), @types/node 26 (intentionally pinned to the Node 22 line). These are listed only; whether to move is a later task.

## 2. Transitive dependencies

### Count per direct dependency

These are distinct packages in each dependency's closure, from the lockfile snapshots, including optional platform binaries. The closures overlap, so the counts don't add up to 409.

| Direct dependency | Transitive packages |
|---|---|
| @prisma/client (pulls `prisma` as a peer) | 176 |
| prisma | 174 |
| vitest | 91 |
| next | 58 |
| @tailwindcss/postcss | 43 |
| @prisma/adapter-better-sqlite3 | 40 |
| better-sqlite3 | 37 |
| 3d-force-graph | 34 |
| tsx | 28 |
| @arkiv-network/sdk 0.8.1 | 16 |
| @arkiv-network/sdk 1.0.1 (alias) | 15 |
| viem | 14 |
| @anthropic-ai/sdk | 8 |
| @types/three | 6 |
| lucide-react | 3 |
| @playwright/test, react-dom, @types/better-sqlite3, @types/react-dom | 2 each |
| @types/node, @types/react | 1 each |
| react, three, zod, typescript, tailwindcss, both fonts | 0 |

### Duplicate versions

There are 21 names with two resolved versions. 13 of them are the `lightningcss` family: one core package and 12 platform binaries.

| Package | Versions | Pulled by |
|---|---|---|
| @arkiv-network/sdk | 0.8.1, 1.0.1 | intentional: direct dependency plus the `sdk-v1` alias |
| lightningcss (+ 12 platform packages) | 1.32.0, 1.33.0 | @tailwindcss/node (1.32.0); vite under vitest (1.33.0) |
| @prisma/debug, @prisma/get-platform | 7.10.1, 7.2.0 | Prisma engines (7.10.1); @prisma/dev (7.2.0) |
| @tweenjs/tween.js | 23.1.3, 25.0.0 | @types/three (23.1.3); three-render-objects (25.0.0) |
| confbox | 0.2.4, 0.3.1 | c12; pkg-types (Prisma config) |
| d3-array | 3.2.1, 3.2.4 | @visx/vendor in Prisma Studio (3.2.1); d3 and three-forcegraph (3.2.4) |
| magic-string | 0.30.21, 1.4.5 | @tailwindcss/node; vitest |
| signal-exit | 3.0.7, 4.1.0 | proper-lockfile; foreground-child |
| std-env | 3.10.0, 4.3.0 | @prisma/dev; vitest |

### Install and lifecycle scripts

Only `preinstall`, `install` and `postinstall` run when a package is installed from the registry. pnpm runs them only for packages in `allowBuilds`. `prepare` scripts do not run for registry installs; 23 packages declare one, which is harmless here.

| Package | Script | In `allowBuilds` | Reached through |
|---|---|---|---|
| better-sqlite3 12.11.1 | `install`: `prebuild-install \|\| node-gyp rebuild --release` | yes | direct; also @prisma/adapter-better-sqlite3 |
| esbuild 0.28.2 | `postinstall`: `node install.js` (checks the platform binary) | yes | tsx, vitest (vite) |
| prisma 7.10.1 | `preinstall`: `node scripts/preinstall-entry.js` | yes | direct (dev), and as a peer of @prisma/client |
| @prisma/engines 7.10.1 | `postinstall`: `node scripts/postinstall.js` (fetches engine binaries) | yes | prisma, @prisma/client |
| sharp 0.35.5 | none: 0.35 ships prebuilt `@img/*` packages | yes (**entry unused**) | next (optional) |
| `@arkiv-agent/db` (our own package) | `postinstall`: `prisma generate` | n/a (workspace scripts always run) | — |

### Native binaries

| Family | How it arrives | Platform packages in the lockfile |
|---|---|---|
| better-sqlite3 | compiled or prebuilt at install (script above); runtime | none (built in place) |
| Prisma engines | downloaded by `@prisma/engines` postinstall | none (downloaded) |
| sharp / libvips | optional platform packages `@img/sharp-*`, `@img/sharp-libvips-*` (next image optimizer) | 24 |
| @next/swc | optional platform packages (Next compiler) | 8 |
| esbuild | optional `@esbuild/*` plus postinstall check | 26 |
| @rolldown/binding | optional platform packages (vite 8 under vitest) | 15 |
| @tailwindcss/oxide | optional platform packages | 11 |
| lightningcss | optional platform packages (two versions, see above) | 22 |
| fsevents | optional, macOS | 1 |

Only the current platform's binaries are installed. 102 of the 409 lockfile entries are binaries for other platforms and are not on disk here.

### Deprecated packages

| Package | Message | Pulled by |
|---|---|---|
| prebuild-install 7.1.3 | "No longer maintained. Please contact the author of the relevant native addon; alternatives are available." | better-sqlite3 12 (its `install` script) |

### Licences other than MIT, ISC, BSD or Apache-2.0

Taken from the installed `package.json` files. Packages for other platforms aren't installed, so their licences weren't read; they are the same families as their installed siblings.

| Licence | Packages | Pulled by |
|---|---|---|
| OFL-1.1 | @fontsource-variable/inter 5.3.0, @fontsource-variable/jetbrains-mono 5.3.0 | direct (fonts) |
| LGPL-3.0-or-later | @img/sharp-libvips-darwin-arm64 1.3.4 (and its other-platform siblings) | next → sharp |
| MPL-2.0 | lightningcss 1.32.0 / 1.33.0, lightningcss-darwin-arm64 (both versions) | @tailwindcss/postcss, vitest |
| EPL-2.0 | elkjs 0.11.1 | prisma (Studio) |
| CC-BY-4.0 | caniuse-lite 1.0.30001819 | next (browserslist) |
| Unlicense | fast-sha256 1.3.0; postgres 3.4.7; robust-predicates 3.0.3 | @anthropic-ai/sdk; prisma (@prisma/dev); prisma (Studio) |
| MIT OR WTFPL | expand-template 2.0.3 | better-sqlite3 → prebuild-install |
| none declared | @arkiv-network/sdk 0.8.1 and 1.0.1 | direct. The package ships `LICENSE.md` (MIT), but `package.json` has no `license` field, so `pnpm licenses list` reports it as unknown (Arkiv feedback F17) |

## 3. Risk signals per direct dependency

These are registry facts on 2026-12-06:
- **Last publish**: the newest version of any tag.
- **Pinned age**: days since our resolved version was published.
- **Maintainers**: the npm maintainer count.
- **Weekly downloads**: from `api.npmjs.org` for 2026-11-29 to 2026-12-05.

| Package @ resolved | Last publish | Pinned published | Pinned age (days) | Maintainers | Weekly downloads |
|---|---|---|---|---|---|
| next@15.5.28 | 2026-12-05 | 2026-10-14 | 52 | 4 | 92.2 M |
| react@19.3.1 | 2026-12-04 | 2026-10-14 | 52 | 2 | 284.8 M |
| react-dom@19.3.1 | 2026-12-04 | 2026-10-14 | 52 | 2 | 269.3 M |
| three@0.187.0 | 2026-10-30 | 2026-10-30 | 36 | 2 | 42.1 M |
| 3d-force-graph@1.80.2 | 2026-11-27 | 2026-11-05 | 30 | **1** | 0.93 M |
| lucide-react@1.63.0 | 2026-12-05 | 2026-10-28 | 38 | **1** | 147.2 M |
| zod@4.6.7 | 2026-10-12 | 2026-10-12 | 54 | **1** | 470.4 M |
| @fontsource-variable/inter@5.3.0 | 2026-07-19 | 2026-07-19 | 139 | 2 | 15.3 M |
| @fontsource-variable/jetbrains-mono@5.3.0 | 2026-07-19 | 2026-07-19 | 139 | 2 | 4.9 M |
| better-sqlite3@12.11.1 | 2026-11-14 | 2026-06-15 | 173 | **1** | 18.3 M |
| @prisma/adapter-better-sqlite3@7.10.1 | 2026-12-01 | 2026-10-15 | 51 | 4 | 0.28 M |
| @prisma/client@7.10.1 | 2026-12-01 | 2026-10-15 | 51 | 4 | 25.4 M |
| prisma@7.10.1 | 2026-12-04 | 2026-10-15 | 51 | **1** | 26.7 M |
| @anthropic-ai/sdk@1.3.0 | 2026-12-03 | 2026-10-23 | 43 | 15 | 80.5 M |
| **@arkiv-network/sdk@0.8.1** | 2026-11-02 | 2026-09-11 | 85 | 2 | **1,085** |
| **@arkiv-network/sdk@1.0.1** (alias `sdk-v1`) | 2026-11-02 | 2026-11-02 | 33 | 2 | **1,085** (same package) |
| viem@2.57.13 | 2026-12-06 | 2026-10-28 | 38 | 2 | 10.5 M |
| tsx@4.23.15 | 2026-09-20 | 2026-09-20 | 76 | **1** | 151.9 M |
| typescript@5.9.3 | 2026-12-06 | 2025-09-30 | 431 | 7 | 470.0 M |
| vitest@5.0.5 | 2026-11-30 | 2026-10-15 | 51 | 5 | 201.8 M |
| @types/node@22.20.5 | 2026-11-26 | 2026-10-01 | 65 | 1 | 713.7 M |
| @playwright/test@1.64.1 | 2026-12-06 | 2026-10-14 | 52 | 5 | 145.8 M |
| tailwindcss@4.3.3 | 2026-12-04 | 2026-07-16 | 142 | 3 | 195.1 M |
| @tailwindcss/postcss@4.3.3 | 2026-12-04 | 2026-07-16 | 142 | 3 | 60.9 M |
| @types/react@19.3.0 | 2026-11-25 | 2026-09-09 | 87 | 1 | 259.6 M |
| @types/react-dom@19.3.0 | 2026-09-09 | 2026-09-09 | 87 | 1 | 217.3 M |
| @types/three@0.187.0 | 2026-10-30 | 2026-10-30 | 36 | 1 | 27.5 M |
| @types/better-sqlite3@9.6.0 | 2026-08-01 | 2026-08-01 | 126 | 1 | 8.5 M |

**What stands out**

- **The npm alias.** `@arkiv-network/sdk-v1` is `npm:@arkiv-network/sdk@1.0.1`. Lockfile and audit paths show it under the real name, so tools that match on the declared name, such as allowlists and Dependabot-style updaters, won't see it. It resolves a second copy of the SDK next to 0.8.1.
- **Arkiv SDK reach.** About 1 k weekly downloads and 2 maintainers. It is the least-used package we depend on at runtime, and it sits on the chain-reading path, so it is the one most worth reading by hand.
- **Single maintainer:**
  - runtime: zod, lucide-react, better-sqlite3, 3d-force-graph;
  - build: prisma;
  - indexer runner: tsx.
  - The @types packages show one account, the DefinitelyTyped bot, so that count means less.
- **Pinned well behind its line.** better-sqlite3 12.11.1 is 173 days old; 13.x is current.
- **The `latest` tag points at a release candidate:** `prisma` `latest` is 8.0.0-rc.40. A `pnpm update --latest` would pull a pre-release.

## 4. Current advisories

Output of `pnpm audit` on this lockfile: 8 advisories in 4 packages. The paths come from the audit findings. `packages__db>…` means the path starts at `packages/db`.

| Advisory | Severity | Package @ installed | Path(s) | Fixed in | Fix within our current ranges? |
|---|---|---|---|---|---|
| GHSA-7qx7-33qx-rqx2: Next.js SVG rejection bypass in image optimization | moderate | next@15.5.28 | `apps/arkiv-agent > next` | 15.5.29 | **Yes.** 15.5.29 is published and satisfies `^15.5.28`: `pnpm update next` |
| GHSA-f3mh-rxg3-f5g2: HttpOnly cookie exposure through an internal response header (Edge runtime) | moderate | next@15.5.28 | same | 15.5.29 | **Yes**, same update |
| GHSA-pc58-hwjq-p385: cross-client response injection and disclosure (self-hosted) | moderate | next@15.5.28 | same | 15.5.29 | **Yes**, same update |
| GHSA-ghv9-86vm-4v8m: cross-spawn command injection on Windows (batch files) | **critical** | cross-spawn@7.0.6 | `packages/db > prisma > @prisma/dev > foreground-child > cross-spawn`, and the same through `@prisma/client > prisma` | 7.1.0 | **Yes.** foreground-child 3.3.1 asks for `^7.0.6`, and 7.1.1 and 7.1.2 are published, so a lockfile refresh of cross-spawn fixes it. Windows only, on a CLI path. |
| GHSA-m6qr-m48x-3xhh: cross-spawn argument injection on Windows (backslashes before a quote) | high | cross-spawn@7.0.6 | same | 7.1.0 | **Yes**, same refresh |
| GHSA-w3gc-668g-rf8f: cross-spawn command injection on Windows (command not a plain program) | high | cross-spawn@7.0.6 | same | 7.1.1 | **Yes**, same refresh (to 7.1.1 or later) |
| GHSA-37g9-w4hg-h9qr: ws memory exhaustion via unbounded automatic pong responses | high | ws@8.21.0 | `packages/{ask,catalogue} > @arkiv-network/sdk > viem > ws`, and `> viem > isows > ws`. viem is shared with the direct dependency and the alias | 8.23.0 | **Yes, through viem.** viem 2.57.13 pins `ws` to exactly 8.21.0, so ws alone can't move. viem 2.58.10 (inside `^2.57.13`) pins 8.23.1: `pnpm update viem`. isows accepts any `ws`. |
| GHSA-7589-6fvf-x4pw: Effect ReDoS in `Schema.TemplateLiteral` compiled regex | high | effect@3.20.0 | `packages/db > prisma > @prisma/config > effect`, and the same through `@prisma/client > prisma` | 3.22.1 | **No.** Every `@prisma/config` 7.x release, through 7.10.1, pins `effect` to exactly 3.20.0, and Prisma 8 is only a release candidate. The only same-major fix is a pnpm `overrides` entry (`effect: ^3.22.1`). That is a config change, left to a later task. |

Audit metadata: 409 total dependencies (247 prod, 125 dev, 113 optional, as pnpm counts them).

**After T03 (2026-12-06):** `pnpm audit` reports no known vulnerabilities. The changes:
- `next` 15.5.29 (specifier `^15.5.29`);
- `viem` 2.58.10 (specifier `^2.58.10`), which brings `ws` 8.23.1 and `ox` 0.14.67;
- `cross-spawn` 7.1.2: a lockfile-only refresh inside foreground-child's `^7.0.6`;
- `effect` 3.22.6 through a new `overrides: effect: ^3.22.1`.

No other package moved. Nothing remains to accept in writing.

## 5. Policy and hygiene, as found

- `pnpm-workspace.yaml`:
  - `allowBuilds` lists esbuild, sharp, better-sqlite3, prisma and @prisma/engines; the `sharp` entry is unused today.
  - One override: `postcss: ^8.5.23`. Next pins postcss 8.4.31 (security review T22 L1).
- There is no `minimumReleaseAge`, no exact-pin policy and no `pnpm audit` step in the gate.
- Exact pins exist only for the Prisma trio (7.10.1) and the SDK alias. `@arkiv-network/sdk` uses `~0.8.1`; everything else is caret.
- An untracked `.pnpm-store/` sits in the main checkout's root. It isn't in this inventory, but Vitest finds the test files inside it and runs them too (noted in PLAN Research).

## How to regenerate

Run these read-only commands from the repo root of a checkout with `node_modules` installed from the current lockfile. Use `npx -y pnpm@11.1.2` if pnpm isn't on PATH.

```bash
pnpm list -r --depth Infinity --json > deps-list.json      # resolved tree per workspace package
pnpm audit --json > audit.json                              # advisories with paths (exit code 1 when any are found)
pnpm licenses list --json > licenses.json                   # licences grouped by licence id
pnpm why <package> -r                                       # paths to one package, e.g. effect, ws, cross-spawn
pnpm outdated -r                                            # resolved vs latest for direct dependencies
npm view <package> --json time dist-tags maintainers        # publish dates, latest tag, maintainers
npm view '<package>@>=<fixed> <<next-major>' version        # is a fixed version published inside our major?
curl -s https://api.npmjs.org/downloads/point/last-week/<package>   # weekly downloads
```

Read the following straight from the files:
- transitive counts, duplicates and deprecations: the `snapshots:` and `packages:` sections of `pnpm-lock.yaml` (`deprecated:` lines, and names with two versions);
- install scripts: the `scripts.preinstall|install|postinstall` field in `node_modules/.pnpm/*/node_modules/*/package.json`, plus a `binding.gyp` with no install script.

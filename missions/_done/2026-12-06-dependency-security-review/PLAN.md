# PLAN — 2026-12-06-dependency-security-review

## Research (orchestrator, 2026-12-06T12:08:13Z)
- **Audit on main (c875af4):** `pnpm audit` reports 8 advisories (1 critical, 4 high, 3 moderate). This is the same set as on 2026-12-05:
  - `next` <=15.5.28: 3 moderate, at runtime (image optimizer SVG bypass, Edge-runtime HttpOnly cookie exposure, cross-client response injection when self-hosted). We pin `^15.5.28`.
  - `cross-spawn` <7.1.1: 1 critical and 2 high, Windows only, through prisma > @prisma/dev (a dev or CLI path).
  - `ws` <8.23.0: 1 high (DoS), through @arkiv-network/sdk > viem > isows.
  - `effect` <=3.22.0: 1 high (ReDoS), through prisma > @prisma/config.
- **Dependency surface:** about 410 resolved packages. Direct runtime dependencies are next, react, react-dom, three, 3d-force-graph, lucide-react, zod, prisma 7.10.1 with better-sqlite3, @anthropic-ai/sdk, viem, @arkiv-network/sdk 0.8.1, and @arkiv-network/sdk 1.0.1 through an npm alias. Dev and build dependencies are typescript, vitest, tsx, @playwright/test, tailwindcss with @tailwindcss/postcss, and the type packages.
- **Policy today:**
  - `pnpm-workspace.yaml` has `allowBuilds` for esbuild, sharp, better-sqlite3, prisma and @prisma/engines, plus one override (postcss ^8.5.23, from Rabdi T22 L1).
  - There is no `minimumReleaseAge`, no exact-pin policy and no audit step in the gate.
  - Ranges are mostly caret.
  - `packageManager` is pnpm@11.1.2 and node is >=22.10.
  - An untracked `.pnpm-store/` sits in the repo root. Vitest picks up its copies, which doubles test runs.
- **Prior work:** Rabdi T07 and T22 security reviews covered the app (keys, SSRF, network parameter), not dependencies. The axe-core assessment (A15) was declined, and the owner rule is never to add it.

## Scope
A broad review of every dependency, direct and transitive, runtime and tooling, then fixes the owner approves:
- known advisories and whether they are reachable;
- supply-chain posture (install scripts, lockfile, release age, pinning, aliases);
- an ongoing policy so it stays reviewed.

## Non-goals
- Adding any new dependency or tool without the owner's OK (AGENTS.md); never axe-core.
- Migrating the Tiramisu SDK from 0.8 to 1.0, unless the review shows a security reason. That would come back to the owner as an amendment.
- App-level security already covered by Rabdi T07 and T22, except where a dependency changes it.
- Production hosting or deployment changes.

## Tasks
| ID | Task | Persona | Tier | Depends |
|---|---|---|---|---|
| T01 | Dependency inventory: every package (direct and transitive) by workspace package; runtime, dev or build-only; install scripts; licence; publish age, maintainers and deprecation; duplicate versions; the SDK alias. Output `docs/security/deps-inventory.md`. No code changes | coder | fast | — |
| T02 | Dependency security review: for each of the 8 advisories, whether we're exposed and whether the vulnerable code is reachable (next image optimizer and Edge use, fetch forwarding; ws in viem WebSocket transport; Windows-only cross-spawn; effect in prisma CLI only). Supply-chain posture: allowBuilds and lifecycle scripts, lockfile integrity, caret ranges, minimumReleaseAge and pnpm 11 trust settings, the npm alias, `.pnpm-store` in the repo, Playwright browsers. Ranked findings, each with a fix and its cost. Arkiv SDK pins go in `arkiv/arkiv-feedback.md` | security_whitehat | alt-frontier | T01 |
| — | **OWNER GATE:** Toby picks which upgrades and policies to apply (dependency changes need the owner's OK) | owner | — | T02 |
| T03 | Apply the approved upgrades (for example next beyond 15.5.28, prisma or overrides for effect and cross-spawn, a ws override). `pnpm audit` is clean, or each remaining advisory is accepted in writing in the inventory doc | coder | frontier | gate |
| T04 | Apply the approved policy: `pnpm-workspace.yaml` settings, pinning rule, `.pnpm-store` moved out of the repo or ignored (and kept out of vitest), an audit script, and a "Dependencies" section in AGENTS.md and README | coder2 | fast | gate |
| T05 | QA regression after T03 and T04: both networks, every page, Ask, indexer smoke, full e2e with the repo config (real Chrome; never `playwright install`) | qa | fast | T03, T04 |
| T06 | Security re-check: verify each fix and the final audit, and confirm no new install scripts or packages were added beyond those approved | security_whitehat | alt-frontier | T03, T04 |

Edges: T01 → T02 → gate → {T03, T04} → {T05, T06}. Findings from T05 and T06 become new coder rows.

## Review lanes
QA (T05) and Security (T06) cover all merged changes. The Orchestrator adjudicates every handoff and is the only merger. The :3140 build is replaced only after an isolated build and smoke checks pass, keeping the previous build until then.

## Done criteria
- `docs/security/deps-inventory.md` exists and is current.
- `pnpm audit` has no high or critical advisory that hasn't been accepted, and each accepted one has a written reachability reason.
- The approved policy is in place and documented in AGENTS.md.
- `pnpm test`, `typecheck`, `build` and e2e are green. QA and Security rows are closed with no open findings.
- Merged to main and pushed under the standing OK, with publish hygiene (no session IDs, home paths or emails).

Approval: owner in chat, 2026-12-06T12:11:25Z ("Approve, release T01").

## Amendments
- 2026-12-06T12:13:27Z: A41 owner: explainer link for the selected-project view on the Decode map. Out of scope for this mission but filed here as the active one. T07 (Coder2, fast, ready). Item: inbox/A41-map-selection-explainer.md.
- 2026-12-06T12:14:18Z: A42 owner: start the performance follow-ups in parallel. T08 Catalogue incremental refresh (Coder2, frontier, after T07), T09 Rabdi history replay spike (QA, fast, ready), T10 change-feed polling profile (Coder, fast, after T01). Measure first; any build beyond that comes back to the owner. Item: inbox/A42-performance-followups.md.
- 2026-12-06T12:14:54Z: A43 owner: the universe map looks flat; stretch its depth. T11 (Coder2, fast, after T07). T08 now depends on T07 and T11. Item: inbox/A43-map-depth.md.
- 2026-12-06T12:15:50Z: A44 owner: Hide all toggle on the Decode map colour key. T12 (Coder, fast, after T01). Item: inbox/A44-legend-hide-all.md.
- 2026-12-06T12:27:25Z: Owner gate after T02 (A16): "all the recommendations". T03 = section C option 1 (in-range updates + effect override), ready now; T04 = option 2 (release-age gate, store, strictDepBuilds, trust settings, gate audit, images.unoptimized, AGENTS.md), now depends on T03; plus a T04 milestone on keeping the Prisma CLI tree (source of cross-spawn) out of the runtime install, after the owner asked why we need cross-spawn.
- 2026-12-06T17:01:50Z: A43 gate: owner accepted T11 ("Merge, add batching"). T13 (Coder, frontier): batch membership lines into one draw to recover 4x CPU frame rate.
- 2026-12-06T17:09:21Z: A45 owner: T08 "Merge, turn it on" (merged 5b1e00e; CATALOGUE_INCREMENTAL=1 for :3140 from next restart), "and implement the two followups". T14 (Coder2, frontier, after T08): full-build readBack index, incremental on by default. T15 (Coder, frontier, after T13): change feed announces late decodes and catch-up spans. Item: inbox/A45-catalogue-followups.md.
- 2026-12-06T21:33:46Z: A46 owner: bring back API compression (lost in T03 when Next 15.5.29 began stripping Content-Encoding from route handlers). T16 (Coder2, frontier). Item: inbox/A46-api-compression.md.

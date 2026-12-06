# T03 — Apply approved upgrades

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T02 and the owner gate (scope comes from the gate decision, recorded as a PLAN amendment)
- **Workspace:** branch to be named at dispatch

## Amendments
- 2026-12-06T12:27:25Z Owner gate (A16, "all the recommendations"): scope is T02 Handoff section C option 1: `pnpm update next viem cross-spawn` (in range; next >= 15.5.29, viem 2.58.x with ws 8.23.1, cross-spawn >= 7.1.1) plus `overrides: effect: ^3.22.1` in pnpm-workspace.yaml. Check `prisma generate` and `prisma migrate deploy` on a copied DB after the effect override; re-run the Tiramisu byte-identical client test (viem minor). Never `pnpm update --latest` (Prisma latest is an 8.0 RC). Runs before T04 so the refresh isn't held by the release-age gate. Branch fix/dep-upgrades, worktree ~/dev/worktrees/arkiv-agent-dep-upgrades.

## Milestones
- [x] Upgrades and overrides exactly as approved at the gate; lockfile regenerated
- [x] `pnpm audit` clean, or each remaining advisory accepted in writing in docs/security/deps-inventory.md with its reachability reason
- [x] Gate green (unit, typecheck, build) and e2e no worse than main

## Acceptance criteria (all tasks)
- [ ] No new dependency, tool or package added without the owner's OK (AGENTS.md); never axe-core or any @axe-core/* package
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log
- 2026-12-06T12:33Z claimed (coder_claude-code_opus-5.5-med).
- 2026-12-06T12:36Z upgrades applied, c33f5e4; audit clean; unit, typecheck, build green. e2e: 14 failures against 2 on a main baseline (same specs, same data).
- 2026-12-06T12:50Z root cause: Next 15.5.29 strips Content-Encoding from route-handler responses; our json() self-gzipped, so clients got raw gzip. Fixed in c0cf155 (plain JSON). e2e back to baseline.
- 2026-12-06T12:46Z review 3/3: candidate c0cf155, board 1af1a3d.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 1af1a3d). Result: queued, watcher live, message 7E148DD1; pickup via the board.

## Handoff

**What changed** (branch fix/dep-upgrades, commits c33f5e4 and c0cf155)
- Upgrades as approved at the gate:
  - `next` 15.5.29 (specifier `^15.5.29`);
  - `viem` 2.58.10 (`^2.58.10` in core and indexer), which pins `ws` 8.23.1 and brings `ox` 0.14.67;
  - `cross-spawn` 7.1.2 (lockfile only);
  - `pnpm-workspace.yaml` `overrides: effect: ^3.22.1` (resolves 3.22.6).
- Lockfile diff is limited to those plus their own dependencies (`@next/env` and its platform binaries, `ox`).
- `docs/security/deps-inventory.md`: an "After T03" note.
- **Compatibility fix (outside the approved list, needed for next 15.5.29):** `apps/arkiv-agent/lib/json.ts` now always returns plain JSON, and `lib/json.test.ts` is rewritten to match.
  - Next 15.5.29's `send-response.js` now strips `content-encoding`, `content-length` and `transfer-encoding` from route-handler responses. That is part of the cross-client response fix.
  - `json()` (from 196aa15) gzipped bodies over 1 KB itself, so browsers received gzip bytes without the header. Ask crashed ("Application error"), record tables stayed empty and the command palette failed: 12 e2e failures.

**Gate:**
- `pnpm audit`: no known vulnerabilities.
- `pnpm install --frozen-lockfile` passes.
- Unit tests: 870, down from 874 because the old gzip tests were replaced by 4 plain-JSON tests. Typecheck and build (Next.js 15.5.29) are green.
- `packages/core` client test: 7/7, including the Tiramisu byte-identical request test.
- `prisma generate` works. `prisma migrate deploy` passes on a copied Rabdi index (no pending migrations) and on an empty DB (all 7 migrations applied).
- e2e full run: 65 passed, 2 failed (decode first-run, price chart). Both also fail on a main baseline run with the same data (decode first-run at 2 of the same specs; price chart is a known environment failure).

**For the owner (flagged):** API responses now go uncompressed. Next doesn't gzip route-handler output.
- The catalogue search payload is 577 KB instead of 97 KB gzipped; the full catalogue is 1.8 MB instead of 177 KB.
- The app runs locally, so this is acceptable short term. If size matters, a later task could:
  - add compression at a reverse proxy, or
  - serve the big payloads as static, pre-compressed files, or
  - shrink them (the palette rows).

**Deviations, flagged**
1. The `json()` fix above is outside the approved list, but required: without it, next 15.5.29 breaks Ask, records and search.
2. `pnpm update next viem cross-spawn` as written also re-resolved unrelated packages: rolldown 1.2.19, a second `@types/node`, postcss, tslib, source-map-js, and an `@emnapi` 2.0 beta. Instead I raised the next and viem specifiers to the fixed versions and ran `pnpm install`. For cross-spawn I added a temporary `cross-spawn: ^7.1.1` override, installed, removed the override and installed again; 7.1.2 stays, inside foreground-child's `^7.0.6`. The end state is the same as approved, with no extra drift and no leftover override.
3. Specifier floors were raised: `next ^15.5.29`, `viem ^2.58.10`.

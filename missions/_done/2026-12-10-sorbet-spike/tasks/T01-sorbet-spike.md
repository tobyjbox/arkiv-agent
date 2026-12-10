# T01 — Sorbet feasibility spike: what ArkivAgent needs to support a third network

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch spike/sorbet, worktree ~/dev/worktrees/arkiv-agent-sorbet-spike (created by the orchestrator from main); push this branch only

## Inputs
- BRIEF.md, PLAN.md (read the "Orchestrator leads": verify them, don't trust them).
- Precedent: `docs/rabdi-spike.md` (same question for Rabdi; mirror its shape), `docs/rabdi-rate-spike.md`, `arkiv/arkiv-feedback.md` F01–F20.
- Code: `packages/core/src/network.ts`, `client.ts`, `query.ts`; `packages/indexer/src/setup.ts`, `reader.ts`, `chain.ts`, `calldata.ts`, `abi.ts`, `attributes.ts`; `packages/db/src/path.ts`; app network switcher (`design/08-network-switcher.md`).
- Throwaway probe scripts go in `scripts/spike/` (as for Rabdi). Public endpoints only; keep probe load light.

## Milestones
- [x] Probe: endpoints, chain id, node version, rate limits/keys; `arkiv_query` options, page size, paging, `atBlock`, select fields; `eth_getLogs` at any age; blocks/tx/receipts
- [x] Decode: run our own `readEvents` + `decodeOps` + attribute decoding on a few hundred Sorbet blocks with creates; say which SDK line (0.8.1 or 1.0.1) reads Sorbet, and what breaks
- [x] Genesis state: confirm how the ~15.7M entities exist (genesis, no events?), estimate a snapshot import (pages, bytes, time at the observed limits) vs events-only, and what each means for history, catalogue and financials
- [x] Code map: every network-name branch and what Sorbet needs there; propose capability flags instead of names where it helps
- [x] Write-up: `docs/sorbet-spike.md` with answer, evidence, options for the owner, and a proposed implementation task list (IDs, dependencies, persona, tier); Arkiv friction in `arkiv/arkiv-feedback.md`

## Acceptance criteria
- [ ] No production code changes (docs, `scripts/spike/`, feedback log only); gate green (unit, typecheck, build)
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>, format in that file)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or the live index files in `data/`; use a scratch DATABASE_URL if a run needs a DB
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T17:51:42Z All five milestones done in one pass: probes, decode check, genesis sizing, code map, write-up. Candidate 3f36759 on spike/sorbet (pushed). Gate green (unit 926, typecheck, build). Owner asked mid-task whether the network version can be read at runtime: answered in the doc (web3_clientVersion only).
- 2026-12-10T17:51:42Z NOTIFY intent: T01 review candidate=3f36759c9cea0b7f5bd4fd65f8fa0341353007ad -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh --kind review (dispatch route); attempt 1.

## Handoff

**Candidate:** `3f36759c9cea0b7f5bd4fd65f8fa0341353007ad` on `spike/sorbet` (pushed; worktree ~/dev/worktrees/arkiv-agent-sorbet-spike).

**What changed (no production code):** `docs/sorbet-spike.md` (answer, evidence, runtime version, genesis sizing, code map with proposed capability flags, owner options, proposed task list T01–T06); `scripts/spike/sorbet.py`, `sorbet-sdk.ts`, `sorbet-decode.ts` (throwaway probes); `arkiv/arkiv-feedback.md` F21–F23.

**Findings in one breath:** Sorbet runs Tiramisu's exact node build (`reth/v2.5.0-189c0df`), so SDK 0.8.1, the `getLogs` reader and the Tiramisu attribute format work unchanged (54/54 live creates match `arkiv_getEntity`; Rabdi format 0/54). But 15.7M of its entities were seeded at genesis with no events or transactions (Sourcify contract records, one owner, never expire); the only events are a load generator (~66 creates per 1,000 blocks, 900-block lifetime). Snapshot of the seeded set: 78,561 pages at ~0.75 s (~16 h sequential; ~31.5 GB without payloads, ~82 GB with). Recommendation: option 2 in two steps (events-only first, snapshot gated on a 1% trial).

**Owner's mid-task question (runtime version):** `web3_clientVersion` gives reth version + commit (Sorbet = Tiramisu = v2.5.0-189c0df; Rabdi v2.7.0-a91d851); no Arkiv version or capability method exists (F21). Confirms the colleagues' view that Sorbet is closer to Tiramisu: same build, same query options and query language (Tiramisu also rejects `&&` now).

**How to verify:** read `docs/sorbet-spike.md`; rerun `python3 scripts/spike/sorbet.py all` (light, public endpoint); decode check per the doc's Reproduce section.

**Deviations / notes**
- PLAN lead "only EntityCreated seen" confirmed; lead "`atBlock` 1000 and head-5000 both answered" only half holds: head-5000 returned 504 for broad queries (F22), while the seeded set reads at any block.
- Parallel snapshot speed (~2 h with 8 readers) is an estimate, not measured; T05 in the proposal measures it.
- `keyStyle` and `nativeSymbol` for Sorbet are not confirmed (no key seen; explorer not inspected).
- Board/task-file commits on main are local, not pushed (grant pushes the task branch only).


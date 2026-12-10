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
- [ ] Probe: endpoints, chain id, node version, rate limits/keys; `arkiv_query` options, page size, paging, `atBlock`, select fields; `eth_getLogs` at any age; blocks/tx/receipts
- [ ] Decode: run our own `readEvents` + `decodeOps` + attribute decoding on a few hundred Sorbet blocks with creates; say which SDK line (0.8.1 or 1.0.1) reads Sorbet, and what breaks
- [ ] Genesis state: confirm how the ~15.7M entities exist (genesis, no events?), estimate a snapshot import (pages, bytes, time at the observed limits) vs events-only, and what each means for history, catalogue and financials
- [ ] Code map: every network-name branch and what Sorbet needs there; propose capability flags instead of names where it helps
- [ ] Write-up: `docs/sorbet-spike.md` with answer, evidence, options for the owner, and a proposed implementation task list (IDs, dependencies, persona, tier); Arkiv friction in `arkiv/arkiv-feedback.md`

## Acceptance criteria
- [ ] No production code changes (docs, `scripts/spike/`, feedback log only); gate green (unit, typecheck, build)
- [ ] No new dependencies (never axe-core)
- [ ] Any Arkiv friction found goes in `arkiv/arkiv-feedback.md` (next free F<nn>, format in that file)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or the live index files in `data/`; use a scratch DATABASE_URL if a run needs a DB
- [ ] Never run `playwright install`

## Progress log

## Handoff

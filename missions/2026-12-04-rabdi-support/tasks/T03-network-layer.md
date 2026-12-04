# T03 — Network layer in packages/core

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** T01 + owner gate
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-network, branch feat/rabdi-network (created at release; never push)
- **Port:** 3122

## Inputs
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- T01 recommended SDK strategy and RPC matrix; `packages/core/src/client.ts`; `.env.example`

## Milestones
- [ ] Network registry: tiramisu and rabdi (id, chain, RPC/WS, explorer, data explorer, block time, page size, key style: header for Tiramisu, URL path for Rabdi); `ARKIV_NETWORK` default rabdi; per-network RPC/key env overrides. Rabdi key: `ARKIV_RABDI_ACCESS_KEY` (owner has one, in the repo-root `.env`; never print it); Tiramisu keeps `ARKIV_API_KEY`. In a worktree, symlink the main checkout's `.env` rather than copying it
- [ ] SDK per T01; `createArkivClient(network, …)`; query helpers that hide paging differences (cursor vs offset, 200 vs 100)
- [ ] Tests: registry, client per network, Tiramisu behaviour identical to main

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] pnpm test, typecheck, build green; no Tiramisu behaviour change
- [ ] Access key never logged or returned in errors
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff


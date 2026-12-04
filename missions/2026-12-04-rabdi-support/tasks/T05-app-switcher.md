# T05 — App network switcher, docs

- **Persona:** coder (Coder2, A09)
- **Model tier:** frontier
- **Depends on:** T02, T03 (runs alongside T04, A09)
- **Workspace:** ~/dev/worktrees/arkiv-agent-rabdi-switcher, branch feat/rabdi-switcher (created at release; never push)
- **Port:** 3124

## Inputs
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- T02 spec (design/08-network-switcher.md, 22 checks); T03 merged; T09 indexed flag (for Ask refusals); apps/arkiv-agent (every page and /api route), README, .env.example, docs/

## Milestones
- [ ] History states (spec section 2 "Network still indexing") built against T04's `historyStatus(network)` contract: `{ state: "complete" | "loading" | "not-built", percent?, oldestBlock? }`. Until T04 merges, use a stub that returns "complete" for Tiramisu and "not-built" when there is no index; at merge it switches to the real one
- [ ] Switcher per T02; every page and API route scoped to the chosen network; Rabdi default
- [ ] Per-network links (explorer, data explorer) and gap states per T02
- [ ] README, .env.example and docs name both networks; screenshots refreshed if they change
- [ ] e2e for both networks and the switcher (375 px included)

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] pnpm test, typecheck, build, prod e2e green; Tiramisu pages match main
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff


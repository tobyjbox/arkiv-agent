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
- [x] History states (spec section 2 "Network still indexing") built against T04's `historyStatus(network)` contract: `{ state: "complete" | "loading" | "not-built", percent?, oldestBlock? }`. Until T04 merges, use a stub that returns "complete" for Tiramisu and "not-built" when there is no index; at merge it switches to the real one
- [x] Switcher per T02; every page and API route scoped to the chosen network; Rabdi default
- [x] Per-network links (explorer, data explorer) and gap states per T02
- [ ] README, .env.example and docs name both networks; screenshots refreshed if they change
- [ ] e2e for both networks and the switcher (375 px included)

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] pnpm test, typecheck, build, prod e2e green; Tiramisu pages match main
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:27:08Z Interrupted (usage limit), recoverable. WIP 37fb0f8: `?network` middleware + header, `lib/network.ts`, history-status stub (Tiramisu complete, Rabdi not-built until T04), network-aware isIndexReady/indexNotReady, picker + palette switch commands, not-built/unknown panels in content area, footer/title per network, all internal links/fetches scoped (NetLink/NetAnchor/useNetHref). Typecheck green. Left: run tests/build; M1 history states (sync, banners); M3 copy inventory + Ask Rabdi limits + SDK 1.0 snippet; M4 docs; M5 e2e.
- 2026-12-04T20:24:49Z Resumed after respawn; merged main (T09 indexed flag) into the branch. M1: history sync state ("History loading · N%"), HistoryBanner on Insights/Financials/Decode, "Not indexed yet" pulse band, "so far" tile captions, catalogue empty state; copy helpers client-safe in lib/history-copy.ts. M2 ticked (switcher + scoping from 37fb0f8). Insights/Financials/calculator copy per network; lifetime finding gated on the network's own sample. 689 tests, typecheck green.
- 2026-12-04T20:32:10Z M3: SDK 1.0 Rabdi snippet (catalogue rabdiSnippet, typechecked against sdk 1.0.1), both snippets captioned; Ask scoped per network (client fetches carried no network before), Rabdi limits (ne/NOT, unindexed) refused client and server side with warn chips + Remove/Ask on Tiramisu; runAskRabdi via core queryPage (offset, <=100); Ask switch keeps question, no re-run; dataset-missing fallback after switch; hackathon cohorts notice off Tiramisu; record dialog explorer per network; block-time guard test. Previewed Tiramisu on 3124 (Ask requests carry network, pending state sends nothing, missing-dataset notice, captions). Rabdi-side UI not renderable until T04 (no Rabdi index).
- 2026-12-04T20:39:20Z Merged main (T04). Stub replaced by T04 historyStatus; app reads each network's own index: pages (onPageIndex), API routes (onRequestIndex), AiSummary and metadata scoped with withNetwork; prisma per network; catalogue build cache, describe in-flight and Ask examples keyed by network. Banner copy follows T04's forward walk ("blocks 1 to N of M indexed"). Verified on 3124 with a local Rabdi fixture (copy of the Tiramisu snapshot marked mid-backfill, one attribute unindexed; not committed): History loading 52%, banner, so-far captions, cohorts notice, Ask refusal with no run request, Ask on Tiramisu keeps the question, SDK 1.0 snippet, no stray Tiramisu copy on Rabdi pages. M4 docs written; screenshots and M5 e2e need Playwright Chromium (not installed; download needs owner OK). 714 tests, typecheck, build green.

## Handoff


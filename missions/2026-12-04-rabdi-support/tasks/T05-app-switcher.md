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
- [x] README, .env.example and docs name both networks; screenshots refreshed if they change
- [x] e2e for both networks and the switcher (375 px included)

## Acceptance criteria
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] pnpm test, typecheck, build, prod e2e green; Tiramisu pages match main
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:27:08Z Interrupted (usage limit), recoverable. WIP 37fb0f8: `?network` middleware + header, `lib/network.ts`, history-status stub (Tiramisu complete, Rabdi not-built until T04), network-aware isIndexReady/indexNotReady, picker + palette switch commands, not-built/unknown panels in content area, footer/title per network, all internal links/fetches scoped (NetLink/NetAnchor/useNetHref). Typecheck green. Left: run tests/build; M1 history states (sync, banners); M3 copy inventory + Ask Rabdi limits + SDK 1.0 snippet; M4 docs; M5 e2e.
- 2026-12-04T20:24:49Z Resumed after respawn; merged main (T09 indexed flag) into the branch. M1: history sync state ("History loading · N%"), HistoryBanner on Insights/Financials/Decode, "Not indexed yet" pulse band, "so far" tile captions, catalogue empty state; copy helpers client-safe in lib/history-copy.ts. M2 ticked (switcher + scoping from 37fb0f8). Insights/Financials/calculator copy per network; lifetime finding gated on the network's own sample. 689 tests, typecheck green.
- 2026-12-04T20:32:10Z M3: SDK 1.0 Rabdi snippet (catalogue rabdiSnippet, typechecked against sdk 1.0.1), both snippets captioned; Ask scoped per network (client fetches carried no network before), Rabdi limits (ne/NOT, unindexed) refused client and server side with warn chips + Remove/Ask on Tiramisu; runAskRabdi via core queryPage (offset, <=100); Ask switch keeps question, no re-run; dataset-missing fallback after switch; hackathon cohorts notice off Tiramisu; record dialog explorer per network; block-time guard test. Previewed Tiramisu on 3124 (Ask requests carry network, pending state sends nothing, missing-dataset notice, captions). Rabdi-side UI not renderable until T04 (no Rabdi index).
- 2026-12-04T20:39:20Z Merged main (T04). Stub replaced by T04 historyStatus; app reads each network's own index: pages (onPageIndex), API routes (onRequestIndex), AiSummary and metadata scoped with withNetwork; prisma per network; catalogue build cache, describe in-flight and Ask examples keyed by network. Banner copy follows T04's forward walk ("blocks 1 to N of M indexed"). Verified on 3124 with a local Rabdi fixture (copy of the Tiramisu snapshot marked mid-backfill, one attribute unindexed; not committed): History loading 52%, banner, so-far captions, cohorts notice, Ask refusal with no run request, Ask on Tiramisu keeps the question, SDK 1.0 snippet, no stray Tiramisu copy on Rabdi pages. M4 docs written; screenshots and M5 e2e need Playwright Chromium (not installed; download needs owner OK). 714 tests, typecheck, build green.
- 2026-12-05T00:49:38Z M4, M5. Owner chose installed Chrome over a Chromium download: playwright.config.ts and scripts/screenshot.mjs launch channel "chrome" with its sandbox on (agent-kit webapp-testing rule). Fake Rabdi fixture deleted. Prod e2e on 3124 (Tiramisu): 37/38. Fixed: chip hit area was 42 px (pseudo-element insets start inside the 1 px border), now 44; ask/catalogue suites ignore Chrome's /favicon.ico 404; dataset title test expects the network in the title. Financials suites needed fee receipts: sampled 54 into the local index (`pnpm fees --network tiramisu --limit 60`, not committed). Remaining failure decode.e2e.ts:52 is pre-existing (owner: flag, don't fix). Screenshots refreshed, README caption 5 Dec 2026. 714 tests, typecheck, build green.
- 2026-12-05T00:50:13Z notify intent: T05 review candidate 0ccef12 (board cb7e2bd) -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge (kind review); attempt 1, pending.
- 2026-12-05T00:50:19Z notify result: attempt 1 queued (ak-nudge message F751CB0E-AADE-420B-9633-3CC7F75F5431, watcher live). Queued only; not delivered or acknowledged.
- 2026-12-05T00:53:19Z F05-01: merged main (T11 light theme) in f9d5f79; conflicts resolved as the finding says (dataset page accent-fill button, layout theme cookie + data-theme, palette light:shadow-soft); picker popover light:shadow-soft. 725 tests, typecheck, build green; e2e 37/38 (decode.e2e.ts:52 pre-existing).
- 2026-12-05T00:53:27Z notify intent: T05 review candidate 1f48bd3 (board 7ba12b1) -> arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge (kind review); attempt 1, pending.
- 2026-12-05T00:53:27Z notify result: attempt 1 no-watcher 8BD28DD6-BAE9-4185-B1DA-D6CADD0946A6 (ak-nudge). Queued only; not delivered or acknowledged.

## Handoff

**What changed (feat/rabdi-switcher, never pushed):** `?network` switcher (chip, palette commands) with Rabdi as default; every page and /api route reads the chosen network's own index (lib/db.ts onIndex/onPageIndex/onRequestIndex/prismaFor); per-network caches (catalogue build, describe in-flight, Ask examples); history states from T04 `historyStatus` (sync "History loading · N%", HistoryBanner, "so far" captions, "Not indexed yet" band, catalogue empty state); not-built and unknown-network panels; per-network explorer links, footer, titles, Insights/Financials copy; Rabdi Ask limits refused client and server side; SDK 1.0 Rabdi snippet; README Networks section, settings, demo.md; e2e network suite and E2E_NETWORK scoping; screenshots refreshed.

**How to verify:** in the worktree, `npx -y pnpm@11.1.2 test` (714), `-r typecheck`, `--filter arkiv-agent build`, then `PORT=3124 npx -y pnpm@11.1.2 --filter arkiv-agent test:e2e` with Google Chrome installed (needs a Tiramisu index with fee receipts: `pnpm fees --network tiramisu`). Open /catalogue (Rabdi not built panel) and /catalogue?network=tiramisu; switch with the chip or ⌘K.

**F05-01 (review round 2):** main (T11) merged in f9d5f79; picker popover and palette carry `light:shadow-soft`; theme-tokens check 10 green. 725 tests.

**Deviations and limits, flagged:**
- e2e: 37/38. decode.e2e.ts:52 fails on main too: it expects phase `decoding` with 3 waiting, but lib/decode-progress.ts (unchanged since 29 Oct) returns `nearly-done` under 50. Not fixed here, per owner.
- Playwright uses installed Chrome (channel "chrome", sandbox on) instead of bundled Chromium; CI or other machines need Chrome installed.
- The app serves no favicon; Chrome's /favicon.ico 404 is filtered in two suites. A real icon is a follow-up.
- Rabdi loading and limit states verified only with a local fake fixture (deleted); with no Rabdi index, e2e covers the not-built state only.
- Screenshots come from a static Tiramisu snapshot, so the top bar reads "Synced 6 h ago · index not updating".
- Both snippets captioned (check 13 vs check 22). Cohort source text says "this network". Ask has no run button, so a Rabdi refusal is no run plus reason and actions in the card. Ask page size stays 50 (<=100) with the existing "Showing first N, more available · Load more". Data Explorer Rabdi support unverified (SPA), so that link is omitted on Rabdi. README index command follows T04. History banner date is an estimate from 2 s blocks ("about").

